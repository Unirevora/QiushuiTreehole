// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFeed } from '../api';
import { createBlockingFilter } from '../lib/blockingWords';
import { parseQuery } from '../search';
import type { Hole, PageResult } from '../types';
import { useFeed } from './useFeed';

vi.mock('../api', () => ({ fetchFeed: vi.fn() }));
const request = vi.mocked(fetchFeed);

function page(firstPid: number, lastPage = 1): PageResult<Hole> {
    const items = Array.from(
        { length: 8 },
        (_, index) =>
            ({
                pid: firstPid - index,
                timestamp: firstPid - index,
                text: '示例',
            }) as Hole,
    );
    return { items, total: 8 * lastPage, lastPage };
}

function renderFeed(query = '', onCommit?: (query: string, visible: Hole[]) => void) {
    const feedViewportRef = { current: document.createElement('div') };
    const blocking = createBlockingFilter([], 'collapse');
    const onReset = vi.fn();
    return renderHook(
        (activeQuery) => {
            const feed = useFeed({
                mode: 'latest',
                activeQuery,
                blocking,
                onReset,
                feedViewportRef,
            });
            useLayoutEffect(() => onCommit?.(activeQuery.source, feed.visibleHoles));
            useLayoutEffect(() => {
                feed.feedSentinelRef.current = document.createElement('div');
            }, [feed.feedSentinelRef]);
            return feed;
        },
        { initialProps: parseQuery(query) },
    );
}

afterEach(() => {
    request.mockReset();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('useFeed', () => {
    it('waits for a posting identity without consuming a request interval', async () => {
        vi.useFakeTimers();
        request.mockResolvedValueOnce(page(50));
        const feed = {
            mode: 'mine' as const,
            activeQuery: parseQuery(''),
            blocking: createBlockingFilter([], 'collapse'),
            onReset: vi.fn(),
            feedViewportRef: { current: null },
        };
        const { result, rerender } = renderHook((feedIdentityId?: number) =>
            useFeed({ ...feed, feedIdentityId }),
        );
        await act(async () => vi.advanceTimersByTimeAsync(0));
        expect(request).not.toHaveBeenCalled();
        expect(result.current.loading).toBe(false);
        rerender(7);
        await act(async () => vi.advanceTimersByTimeAsync(0));
        expect(request).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ exclusiveId: 7 }));
        expect(result.current.holes).toEqual(page(50).items);
    });

    it('does not render or filter the old list under a new search even for a single commit', async () => {
        const commits: number[][] = [];
        request.mockResolvedValueOnce(page(50)).mockResolvedValueOnce(page(20));
        const { rerender } = renderFeed('旧', (query, visible) => {
            if (query === '新') commits.push(visible.map((post) => post.pid));
        });
        await act(async () => {});
        vi.useFakeTimers();
        act(() => rerender(parseQuery('新')));
        await act(async () => vi.advanceTimersByTimeAsync(200));
        expect(commits.at(-1)?.[0]).toBe(20);
        expect(commits.flat()).not.toContain(50);
    });

    it('carries a published post home without mixing in search results or keeping it on a later refresh', async () => {
        vi.useFakeTimers();
        request
            .mockResolvedValueOnce(page(50))
            .mockResolvedValueOnce(page(20))
            .mockResolvedValueOnce(page(10));
        const { result, rerender } = renderFeed('搜索');
        await act(async () => vi.advanceTimersByTimeAsync(0));
        const published = page(100).items[0];
        act(() => {
            result.current.prependPublished(published);
            rerender(parseQuery(''));
        });
        await act(async () => vi.advanceTimersByTimeAsync(200));
        expect(result.current.holes).toEqual([published, ...page(20).items]);
        act(() => {
            void result.current.loadFirstPage();
        });
        await act(async () => vi.advanceTimersByTimeAsync(200));
        expect(result.current.holes).toEqual(page(10).items);
    });

    it('preserves a new local post if the first request completes after publication', async () => {
        let deliver!: (response: PageResult<Hole>) => void;
        request.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    deliver = resolve;
                }),
        );
        const { result } = renderFeed();
        const published = page(100).items[0];
        act(() => result.current.prependPublished(published));
        await act(async () => deliver(page(50)));

        expect(result.current.holes[0]).toBe(published);
        expect(result.current.holes).toHaveLength(9);
    });

    it('ignores late errors from the previous query even when transport does not honor abort', async () => {
        let rejectStale!: (error: Error) => void;
        request.mockImplementationOnce(
            () =>
                new Promise((_, reject) => {
                    rejectStale = reject;
                }),
        );
        request.mockResolvedValueOnce(page(50));
        const { result, rerender } = renderFeed('旧');
        const previous = request.mock.calls[0][0].signal;

        await act(async () => rerender(parseQuery('新')));
        expect(previous?.aborted).toBe(true);
        await act(async () => rejectStale(new Error('过期响应')));
        expect(result.current.holes[0].pid).toBe(50);
        expect(result.current.feedError).toBe('');
        expect(result.current.loading).toBe(false);
    });

    it('re-arms the sentinel after duplicate-only batches and ignores old queued intersections', async () => {
        vi.useFakeTimers();
        const intersect: (() => void)[] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
                    intersect.push(() => callback([{ isIntersecting: false }, { isIntersecting: true }]));
                }
                observe() {}
                disconnect() {}
            },
        );
        request
            .mockResolvedValueOnce(page(16, 3))
            .mockResolvedValueOnce(page(16, 3))
            .mockResolvedValueOnce(page(8, 3));
        const { result } = renderFeed('-:示例');
        await act(async () => vi.advanceTimersByTimeAsync(0));
        const previous = result.current.holes;
        expect(result.current.visibleHoles).toHaveLength(0);
        expect(result.current.hasMore).toBe(true);
        await act(async () => {
            intersect[0]();
            intersect[0]();
            await vi.advanceTimersByTimeAsync(200);
        });
        expect(result.current.holes).toBe(previous);
        expect(intersect).toHaveLength(2);
        await act(async () => {
            intersect[0]();
            await vi.advanceTimersByTimeAsync(200);
        });
        expect(request).toHaveBeenCalledTimes(2);
        await act(async () => intersect[1]());
        expect(request.mock.calls.map(([options]) => options.page)).toEqual([1, 2, 3]);
        expect(result.current.holes).toHaveLength(16);
        expect(result.current.hasMore).toBe(false);
    });
});
