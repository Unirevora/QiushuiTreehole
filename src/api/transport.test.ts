// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchCommentImage, fetchHoleImage } from './media';
import { fetchFeed } from './posts';
import { AUTH_EXPIRED_EVENT, chapiRequest, readCookie, request, requestEnvelope } from './transport';

vi.mock('./demo', () => ({ isDemo: false }));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('transport', () => {
    it.each([
        [{ total: 17 }, 3],
        [{ total: 17, last_page: 4 }, 4],
        [{}, 1],
    ] as const)(
        'uses page metadata before inferring the last page from length (%j)',
        async (metadata, expected) => {
            vi.stubGlobal('fetch', async () => Response.json({ data: { list: [{ pid: 1 }], ...metadata } }));
            const page = await fetchFeed({ mode: 'latest', page: 1, limit: 8 });
            expect(page.lastPage).toBe(expected);
        },
    );

    it('matches complete cookie names and tolerates malformed encoded values', () => {
        const cookies = vi.spyOn(document, 'cookie', 'get');
        cookies.mockReturnValue('not_pku_uid=2;pku_uid=7%3D3; other=3');
        expect(readCookie('pku_uid')).toBe('7=3');
        cookies.mockReturnValue('pku_uid=%E4; other=3');
        expect(readCookie('pku_uid')).toBe('');
        expect(readCookie('other')).toBe('3');
    });

    it('reads cookies once per request and lets FormData set its own boundary', async () => {
        const cookies = vi
            .spyOn(document, 'cookie', 'get')
            .mockReturnValue('pku_token=example; XSRF-TOKEN=a%2Bb');
        const fetch = vi.fn(async (_path: string, init: RequestInit) => {
            const headers = new Headers(init.headers);
            expect(headers.get('Authorization')).toBe('Bearer example');
            expect(headers.get('X-XSRF-TOKEN')).toBe('a+b');
            expect(headers.get('Content-Type')).toBeNull();
            return Response.json({ data: 1 });
        });
        vi.stubGlobal('fetch', fetch);
        await expect(chapiRequest('/upload', { method: 'POST', body: new FormData() })).resolves.toBe(1);
        expect(cookies).toHaveBeenCalledOnce();
    });

    it('announces an expired session when the server answers 401', async () => {
        const listener = vi.fn();
        window.addEventListener(AUTH_EXPIRED_EVENT, listener);
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(null, { status: 401 })),
        );

        await expect(request('/pku_hole')).rejects.toMatchObject({ name: 'AuthError' });
        expect(listener).toHaveBeenCalledTimes(1);

        window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
    });

    it('returns the payload of a successful envelope', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(JSON.stringify({ success: true, data: { list: [1, 2] } }), {
                        status: 200,
                        headers: { 'content-type': 'application/json' },
                    }),
            ),
        );

        await expect(request('/pku_hole')).resolves.toEqual({ list: [1, 2] });
    });

    it('preserves cancellation during response decoding', async () => {
        const aborted = new DOMException('Aborted', 'AbortError');
        const response = new Response();
        vi.spyOn(response, 'json').mockRejectedValue(aborted);
        vi.stubGlobal('fetch', async () => response);
        await expect(chapiRequest('/list')).rejects.toBe(aborted);
    });

    it.each(['bad json', 'null', '[]', '"data"'])('rejects invalid envelopes (%s)', async (body) => {
        vi.stubGlobal('fetch', async () => new Response(body));
        await expect(request('/list')).rejects.toThrow('服务器返回了无效响应');
    });

    it('distinguishes business failures from raw verification envelopes', async () => {
        const failure = { code: 40077, message: '需要验证' };
        vi.stubGlobal('fetch', async () => Response.json(failure));
        await expect(chapiRequest('/list')).rejects.toThrow('需要验证');
        await expect(requestEnvelope('/course/score_v2')).resolves.toEqual(failure);
    });

    it('announces unauthorized media requests and rejects error documents before creating URLs', async () => {
        const listener = vi.fn();
        window.addEventListener(AUTH_EXPIRED_EVENT, listener, { once: true });
        const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:sample');
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(new Response(null, { status: 401 }))
                .mockResolvedValueOnce(Response.json({ success: false }))
                .mockResolvedValueOnce(new Response('<html>', { headers: { 'content-type': 'text/html' } }))
                .mockResolvedValueOnce(
                    new Response('image', { headers: { 'content-type': 'application/octet-stream' } }),
                ),
        );
        await expect(fetchHoleImage(1)).rejects.toMatchObject({ name: 'AuthError' });
        expect(listener).toHaveBeenCalledOnce();
        await expect(fetchCommentImage(1)).resolves.toBe('');
        await expect(fetchCommentImage(2)).resolves.toBe('');
        await expect(fetchCommentImage(3)).resolves.toBe('blob:sample');
        expect(createUrl).toHaveBeenCalledOnce();
    });
});
