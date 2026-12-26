import { expect, test, vi } from 'vitest';
import { createMediaPool } from './mediaResource';

test('shares one active request and object URL until the last consumer releases it', async () => {
    const revoke = vi.fn();
    const load = vi.fn(async () => 'blob:shared');
    const acquire = createMediaPool(revoke);
    const first = acquire('thumbnail:123', load);
    const second = acquire('thumbnail:123', load);

    expect(load).toHaveBeenCalledTimes(1);
    expect(await first.url).toBe('blob:shared');
    expect(await second.url).toBe('blob:shared');
    first.release();
    first.release();
    expect(revoke).not.toHaveBeenCalled();
    second.release();
    expect(revoke.mock.calls).toEqual([['blob:shared']]);
});

test('aborts an abandoned request and releases its late URL without affecting a retry', async () => {
    const revoke = vi.fn();
    let resolveAbandoned: (url: string) => void = () => undefined;
    const acquire = createMediaPool(revoke);
    const load = vi.fn<(signal: AbortSignal) => Promise<string>>(
        () =>
            new Promise<string>((resolve) => {
                resolveAbandoned = resolve;
            }),
    );
    const abandoned = acquire('thumbnail:123', load);
    abandoned.release();
    expect(load.mock.calls[0][0].aborted).toBe(true);

    const retry = acquire('thumbnail:123', async () => 'blob:retry');
    resolveAbandoned('blob:late');
    await abandoned.url;
    expect(await retry.url).toBe('blob:retry');
    expect(revoke.mock.calls).toEqual([['blob:late']]);
    retry.release();
    expect(revoke.mock.calls).toEqual([['blob:late'], ['blob:retry']]);
});

test('retains recently released object URLs up to maxCached and evicts oldest', async () => {
    const revoke = vi.fn();
    let count = 0;
    const load = vi.fn(async () => `blob:item-${++count}`);
    const acquire = createMediaPool(revoke, 2);

    const a = acquire('a', load);
    expect(await a.url).toBe('blob:item-1');
    a.release();
    expect(revoke).not.toHaveBeenCalled();

    const aAgain = acquire('a', load);
    expect(await aAgain.url).toBe('blob:item-1');
    expect(load).toHaveBeenCalledTimes(1);
    aAgain.release();

    const b = acquire('b', load);
    expect(await b.url).toBe('blob:item-2');
    b.release();

    const c = acquire('c', load);
    expect(await c.url).toBe('blob:item-3');
    c.release();

    expect(revoke.mock.calls).toEqual([['blob:item-1']]);
});

test('releasing a failed request cannot remove its successful retry from the eviction queue', async () => {
    const revoke = vi.fn();
    const acquire = createMediaPool(revoke, 1);
    const failed = acquire('a', async () => '');
    expect(await failed.url).toBe('');

    const retry = acquire('a', async () => 'blob:retry');
    await retry.url;
    retry.release();
    failed.release();
    const next = acquire('b', async () => 'blob:other');
    await next.url;
    next.release();
    expect(revoke.mock.calls).toEqual([['blob:retry']]);
});
