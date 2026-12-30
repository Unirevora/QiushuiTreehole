// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { watchAndroidLogin } from './androidLoginWatch';

const accepted = () => Response.json({ code: 20000, data: { uid: 17 } });

beforeEach(() => {
    vi.useFakeTimers();
    history.replaceState(null, '', '/web/');
    localStorage.setItem('token', 'example');
    localStorage.setItem('pku-uuid', 'test-device');
});

afterEach(async () => {
    window.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
    document.body.replaceChildren();
});

it('waits for delayed login and coalesces duplicate WebView events', async () => {
    const fetch = vi.fn(async () => accepted());
    vi.stubGlobal('fetch', fetch);
    localStorage.removeItem('token');
    const enter = vi.fn();
    const done = watchAndroidLogin(enter);
    await watchAndroidLogin(enter);
    await vi.advanceTimersByTimeAsync(1500);
    expect(fetch).not.toHaveBeenCalled();
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('pku_token=example');
    await vi.advanceTimersByTimeAsync(500);
    await done;
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
        '/chapi/api/v3/users/info',
        expect.objectContaining({
            redirect: 'error',
            credentials: 'same-origin',
            cache: 'no-store',
        }),
    );
    expect(enter).toHaveBeenCalledExactlyOnceWith();
    expect(vi.getTimerCount()).toBe(0);
});

it.each([40009, 40010, 40099, 401])(
    'keeps the official UI for %d until the session changes',
    async (code) => {
        const fetch = vi
            .fn(async () => accepted())
            .mockResolvedValueOnce(
                code === 401
                    ? new Response(null, { status: 401 })
                    : Response.json({ code, data: { uid: 17 } }),
            );
        vi.stubGlobal('fetch', fetch);
        const enter = vi.fn();
        const done = watchAndroidLogin(enter);
        await vi.advanceTimersByTimeAsync(5000);
        expect(fetch).toHaveBeenCalledOnce();
        expect(enter).not.toHaveBeenCalled();
        localStorage.setItem('token', 'new-example');
        await vi.advanceTimersByTimeAsync(500);
        await done;
        expect(enter).toHaveBeenCalledOnce();
    },
);

it('skips a challenge dialog and discards success if the URL changes mid-request', async () => {
    const fetch = vi.fn(async () => {
        history.replaceState(null, '', '/verification');
        return accepted();
    });
    vi.stubGlobal('fetch', fetch);
    document.body.innerHTML = '<dialog open></dialog>';
    const enter = vi.fn();
    const done = watchAndroidLogin(enter);
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetch).not.toHaveBeenCalled();
    document.body.replaceChildren();
    await vi.advanceTimersByTimeAsync(500);
    await done;
    expect(fetch).toHaveBeenCalledOnce();
    expect(enter).not.toHaveBeenCalled();
});

it('aborts requests on departure and ignores late responses', async () => {
    let resolve!: (value: Response) => void;
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
        () =>
            new Promise<Response>((r) => {
                resolve = r;
            }),
    );
    vi.stubGlobal('fetch', fetch);
    const enter = vi.fn();
    const done = watchAndroidLogin(enter);
    await vi.advanceTimersByTimeAsync(500);
    window.dispatchEvent(new Event('pagehide'));
    expect(fetch.mock.calls[0][1].signal?.aborted).toBe(true);
    resolve(accepted());
    await done;
    expect(enter).not.toHaveBeenCalled();
});

it('stops after a bounded wait if account info is missing', async () => {
    const fetch = vi.fn(async () => Response.json({ success: true, data: {} }));
    vi.stubGlobal('fetch', fetch);
    const enter = vi.fn();
    const done = watchAndroidLogin(enter);
    await vi.advanceTimersByTimeAsync(91000);
    await done;
    expect(fetch).toHaveBeenCalledOnce();
    expect(enter).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
});
