// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { checkReleaseUpdate, latestDownload } from './releaseUpdate';

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

test('automatic checks cache successful versions for an hour, manual checks bypass the cache', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(async () => Response.json({ tag_name: 'qiushui-v1.2.0' }));
    vi.stubGlobal('fetch', fetch);
    await checkReleaseUpdate('1.2.0');
    expect((await checkReleaseUpdate('1.2.0')).installUrl).toBeUndefined();
    expect(fetch).toHaveBeenCalledOnce();
    await checkReleaseUpdate('1.2.0', true);
    expect(fetch).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(3600000);
    await checkReleaseUpdate('1.2.0');
    expect(fetch).toHaveBeenCalledTimes(3);
});

test('rate limits fall back to the newest dated release, skipping drafts', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValueOnce(new Response(null, { status: 429 }))
            .mockResolvedValueOnce(new Response('## [1.2.1] - 未发布\n\n## [1.2.0] - 2026-12-26\n')),
    );
    expect(await checkReleaseUpdate('1.1.19')).toEqual({ version: '1.2.0', installUrl: latestDownload });
});

test('failures are not cached and a retry can recover', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
            .mockRejectedValueOnce(new TypeError('offline'))
            .mockResolvedValueOnce(Response.json({ tag_name: 'qiushui-v1.2.0' })),
    );
    await expect(checkReleaseUpdate('1.2.0')).rejects.toThrow('检查更新超时');
    expect((await checkReleaseUpdate('1.2.0')).version).toBe('1.2.0');
});
