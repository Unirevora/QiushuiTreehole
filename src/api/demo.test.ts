// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { waitForDemo } from './demo';
import { fetchFeed } from './posts';
import { fetchComments } from './comments';
import { commentsForHole, mockHoles } from '../mock';

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

test('rejects pre-cancelled requests immediately and detaches listeners on completion', async () => {
    vi.useFakeTimers();
    const cancelled = new AbortController();
    cancelled.abort();
    await expect(waitForDemo(cancelled.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(vi.getTimerCount()).toBe(0);

    const active = new AbortController();
    const remove = vi.spyOn(active.signal, 'removeEventListener');
    const completed = waitForDemo(active.signal);
    await vi.runAllTimersAsync();
    await completed;
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
});

test('searching by post number includes both the original and posts that reference it', async () => {
    vi.useFakeTimers();
    const result = fetchFeed({ mode: 'latest', page: 1, limit: 8, keyword: '39403877' });
    await vi.runAllTimersAsync();
    const { items } = await result;
    expect(items.map((item) => item.pid)).toEqual(expect.arrayContaining([39403877, 39403910]));
});

test('demo reply counts are real and newest-first pagination includes a cross-page quote', async () => {
    vi.useFakeTimers();
    for (const hole of mockHoles) expect(commentsForHole(hole)).toHaveLength(hole.reply);
    const course = mockHoles.find((hole) => hole.pid === 39403741)!;
    const pages = Promise.all([fetchComments(course, 1, 'desc'), fetchComments(course, 2, 'desc')]);
    await vi.runAllTimersAsync();
    const [first, second] = await pages;
    const target = first.items[0].quote?.cid;
    expect(first.items).toHaveLength(15);
    expect(first.items.some((item) => item.cid === target)).toBe(false);
    expect(second.items).toHaveLength(3);
    expect(second.items.some((item) => item.cid === target)).toBe(true);
});
