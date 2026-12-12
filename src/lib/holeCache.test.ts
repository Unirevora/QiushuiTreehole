import { describe, expect, it, vi } from 'vitest';
import type { Hole } from '../types';
import { createHoleCache } from './holeCache';

function makeHole(pid: number): Hole {
    return {
        pid,
        text: `hole ${pid}`,
        type: 'text',
        timestamp: 1_700_000_000,
        likenum: 0,
        reply: 0,
        is_follow: 0,
    };
}

describe('createHoleCache', () => {
    it('deduplicates concurrent loads and serves cached holes within TTL', async () => {
        let now = 1_000;
        const loader = vi.fn(async (pid: number) => makeHole(pid));
        const cache = createHoleCache(loader, () => now);

        const [first, second] = await Promise.all([cache.load(123), cache.load(123)]);
        expect(first.pid).toBe(123);
        expect(second.pid).toBe(123);
        expect(loader).toHaveBeenCalledTimes(1);

        const third = await cache.load(123);
        expect(third.pid).toBe(123);
        expect(loader).toHaveBeenCalledTimes(1);

        now += 31_000;
        await cache.load(123);
        expect(loader).toHaveBeenCalledTimes(2);
    });

    it('rejects aborted callers without aborting shared in-flight request', async () => {
        const loader = vi.fn(async (pid: number) => makeHole(pid));
        const cache = createHoleCache(loader);
        const controller = new AbortController();

        const abortedPromise = cache.load(456, controller.signal);
        const activePromise = cache.load(456);
        controller.abort();

        await expect(abortedPromise).rejects.toMatchObject({ name: 'AbortError' });
        await expect(activePromise).resolves.toMatchObject({ pid: 456 });
    });

    it('cancels an unused request and isolates its late response from a retry', async () => {
        let finish!: (hole: Hole) => void;
        const loader = vi.fn<(pid: number, signal?: AbortSignal) => Promise<Hole>>(async (pid) =>
            makeHole(pid),
        );
        loader.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
        const cache = createHoleCache(loader);
        const first = new AbortController();
        const second = new AbortController();
        const a = cache.load(1, first.signal);
        const b = cache.load(1, second.signal);
        const transport = loader.mock.calls[0][1];

        first.abort();
        expect(transport?.aborted).toBe(false);
        second.abort();
        expect(transport?.aborted).toBe(true);
        await expect(a).rejects.toMatchObject({ name: 'AbortError' });
        await expect(b).rejects.toMatchObject({ name: 'AbortError' });
        await expect(cache.load(1)).resolves.toEqual(makeHole(1));

        finish({ ...makeHole(1), text: 'stale' });
        await Promise.resolve();
        expect(cache.read(1)?.text).toBe('hole 1');
        await expect(cache.load(1, first.signal)).rejects.toMatchObject({ name: 'AbortError' });
        await expect(cache.load(2, first.signal)).rejects.toMatchObject({ name: 'AbortError' });
        expect(loader).toHaveBeenCalledTimes(2);
    });
});
