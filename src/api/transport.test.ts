// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTH_EXPIRED_EVENT, request } from './transport';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('transport', () => {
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
});
