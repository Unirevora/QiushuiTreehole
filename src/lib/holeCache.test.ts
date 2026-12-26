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

    it('applies local changes in order to pending requests and cached posts, never to misses', async () => {
        let now = 0;
        const cache = createHoleCache(
            async (pid) => makeHole(pid),
            () => now,
        );
        cache.write(makeHole(2));
        const pending = cache.load(1);
        const append = (hole: Hole) => ({ ...hole, text: hole.text + '!' });
        cache.update(1, append);
        cache.update(3, append);
        cache.updateAll((hole) => ({ ...hole, text: hole.text + '?' }));
        await expect(pending).resolves.toMatchObject({ text: 'hole 1!?' });
        expect(cache.read(1)?.text).toBe('hole 1!?');
        expect(cache.read(2)?.text).toBe('hole 2?');
        expect(cache.read(3)).toBeUndefined();

        now = 29_999;
        cache.update(2, append);
        expect(cache.read(2)?.text).toBe('hole 2?!');
        now++;
        cache.updateAll(append);
        expect(cache.read(2)).toBeUndefined();
    });

    it('serves a newly supplied post to waiting readers and ignores the late download', async () => {
        let finish!: (hole: Hole) => void;
        const loader = vi.fn((_pid: number, signal?: AbortSignal) => {
            expect(signal?.aborted).toBe(false);
            return new Promise<Hole>((resolve) => (finish = resolve));
        });
        const cache = createHoleCache(loader);
        const pending = cache.load(1);
        const newer = { ...makeHole(1), text: 'new' };
        cache.update(1, (hole) => ({ ...hole, is_praise: 1 }));
        cache.write(newer);
        expect(loader.mock.calls[0][1]?.aborted).toBe(true);
        await expect(pending).resolves.toEqual({ ...newer, is_praise: 1 });
        finish(makeHole(1));
        await Promise.resolve();
        expect(cache.read(1)).toBe(await pending);
    });

    it('evicts by write order and retries failed loads', async () => {
        const loader = vi.fn(async (pid: number) => makeHole(pid));
        loader.mockRejectedValueOnce(new Error('offline'));
        const cache = createHoleCache(loader);
        await expect(cache.load(1)).rejects.toThrow('offline');
        await expect(cache.load(1)).resolves.toEqual(makeHole(1));
        for (let pid = 2; pid <= 48; pid++) cache.write(makeHole(pid));
        cache.write(makeHole(1));
        cache.write(makeHole(49));
        expect(cache.read(1)).toEqual(makeHole(1));
        expect(cache.read(2)).toBeUndefined();
        expect(cache.read(49)).toEqual(makeHole(49));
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
