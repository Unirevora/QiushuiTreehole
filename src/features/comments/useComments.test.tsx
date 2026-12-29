// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchComments, setBestAnswer } from '../../api';
import { createDiscussionCache } from '../../lib/discussionCache';
import { readPreference } from '../../lib/preferences';
import type { Hole, TreeholeComment } from '../../types';
import { useComments } from './useComments';

vi.mock('../../api', () => ({ fetchComments: vi.fn(), setBestAnswer: vi.fn() }));

const requestComments = vi.mocked(fetchComments);
const requestSetBest = vi.mocked(setBestAnswer);

const hole = { pid: 39403877, reply: 4, kind: 0 } as Hole;
const bountyHole = { pid: 39405001, reply: 1, kind: 1, islz: 1, has_reward_good: 0 } as Hole;

function comment(cid: number, overrides: Partial<TreeholeComment> = {}): TreeholeComment {
    return {
        cid,
        pid: hole.pid,
        name: `洞友${cid}`,
        text: `评论 ${cid}`,
        timestamp: cid,
        is_lz: 0,
        ...overrides,
    } as TreeholeComment;
}

function page(items: TreeholeComment[], total: number, lastPage: number) {
    return { items, total, lastPage };
}

function renderComments(target: Hole = hole) {
    const onBestAnswerSelected = vi.fn();
    const onNotice = vi.fn();
    const view = renderHook(() => useComments({ hole: target, onBestAnswerSelected, onNotice }));
    return { ...view, onBestAnswerSelected, onNotice };
}

async function flush() {
    await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
    });
}

describe('useComments', () => {
    beforeEach(() => {
        requestComments.mockReset();
        requestSetBest.mockReset();
    });

    it('loads the first page and reports whether more pages remain', async () => {
        requestComments.mockResolvedValue(page([comment(1), comment(2)], 4, 2));
        const { result } = renderComments();
        await flush();

        expect(result.current.comments.map((item) => item.cid)).toEqual([1, 2]);
        expect(result.current.hasMore).toBe(true);
        expect(result.current.loading).toBe(false);
    });

    it('appends the next page without duplicating comments it already has', async () => {
        requestComments
            .mockResolvedValueOnce(page([comment(1), comment(2)], 4, 2))
            .mockResolvedValueOnce(page([comment(2), comment(3)], 4, 2));
        const { result } = renderComments();
        await flush();

        await act(async () => {
            await result.current.loadMore();
        });

        expect(result.current.comments.map((item) => item.cid)).toEqual([1, 2, 3]);
        expect(result.current.hasMore).toBe(false);
    });

    it('keeps a reply published while the first page was in flight, after the older pages', async () => {
        let resolve!: (value: ReturnType<typeof page>) => void;
        requestComments
            .mockReturnValueOnce(new Promise((done) => (resolve = done)))
            .mockResolvedValueOnce(page([comment(1), comment(2), comment(2), comment(3)], 3, 2));
        const { result } = renderComments();
        act(() => result.current.addPublishedComment(comment(3)));
        await act(async () => resolve(page([comment(1), comment(1)], 2, 2)));
        expect(result.current.comments.map(({ cid }) => cid)).toEqual([1, 3]);
        await act(async () => {
            await result.current.loadMore();
        });
        expect(result.current.comments.map(({ cid }) => cid)).toEqual([1, 2, 3]);
    });

    it('retains successful pages on a failed search and retries the failed page', async () => {
        requestComments
            .mockResolvedValueOnce(page([comment(1)], 3, 3))
            .mockResolvedValueOnce(page([comment(2), comment(2)], 3, 3))
            .mockRejectedValueOnce(new Error('暂时离线'))
            .mockResolvedValueOnce(page([comment(3)], 3, 3));
        const { result, onNotice } = renderComments();
        await flush();
        await act(async () => {
            await result.current.loadMore(() => undefined);
        });
        expect(onNotice).toHaveBeenCalledWith('暂时离线');
        expect(result.current.comments.map(({ cid }) => cid)).toEqual([1, 2]);
        await act(async () => {
            await result.current.loadMore();
        });
        expect(requestComments.mock.calls.map(([, index]) => index)).toEqual([1, 2, 3, 3]);
        expect(result.current.comments.map(({ cid }) => cid)).toEqual([1, 2, 3]);
    });

    it('stops paging as soon as the finder reports a match', async () => {
        requestComments
            .mockResolvedValueOnce(page([comment(1)], 6, 3))
            .mockResolvedValueOnce(page([comment(3)], 6, 3));
        const { result } = renderComments();
        await flush();

        const find = vi.fn((items: TreeholeComment[]) => items.find((item) => item.cid === 3));
        let found: TreeholeComment | null | undefined;
        await act(async () => {
            found = await result.current.loadMore(find);
        });

        expect(found?.cid).toBe(3);
        expect(requestComments).toHaveBeenCalledTimes(2);
        expect(result.current.hasMore).toBe(true);
    });

    it('refetches from the first page when the sort order changes', async () => {
        requestComments.mockResolvedValue(page([comment(1)], 1, 1));
        const { result } = renderComments();
        await flush();

        await act(async () => {
            result.current.setSort('desc');
        });
        await flush();

        expect(requestComments).toHaveBeenLastCalledWith(hole, 1, 'desc', expect.any(AbortSignal));
    });

    it('ignores duplicate next-page requests and stale pages after switching sort', async () => {
        let resolve!: (data: ReturnType<typeof page>) => void;
        requestComments
            .mockResolvedValueOnce(page([comment(1)], 2, 2))
            .mockReturnValueOnce(new Promise((done) => (resolve = done)))
            .mockRejectedValueOnce(new Error('暂时离线'));
        const { result } = renderComments();
        await flush();
        act(() => {
            void result.current.loadMore();
            void result.current.loadMore();
        });
        expect(requestComments).toHaveBeenCalledTimes(2);
        await act(async () => result.current.setSort('desc'));
        expect(requestComments.mock.calls[1][3]?.aborted).toBe(true);
        await act(async () => resolve(page([comment(2)], 2, 2)));
        expect(result.current.error).toBe('暂时离线');
        expect(result.current.hasMore).toBe(false);
        expect(result.current.comments).toEqual([]);
    });

    it('remembers only explicit choices in last-order mode and restores the matching cache', async () => {
        const cache = createDiscussionCache();
        cache.write(hole.pid, 'asc', page([comment(1)], 2, 2));
        cache.write(hole.pid, 'desc', page([comment(2)], 2, 2));
        const renderOrder = (defaultSort: 'last' | 'asc' | 'desc') =>
            renderHook(() =>
                useComments({
                    hole,
                    cache,
                    defaultSort,
                    onBestAnswerSelected: vi.fn(),
                    onNotice: vi.fn(),
                }),
            );
        const newest = renderOrder('desc');
        expect(newest.result.current.comments[0].cid).toBe(2);
        act(() => newest.result.current.setSort('asc'));
        expect(readPreference('comment-sort')).toBeNull();
        newest.unmount();
        const first = renderOrder('last');
        expect(first.result.current.sort).toBe('asc');
        act(() => first.result.current.setSort('desc'));
        first.unmount();
        expect(renderOrder('last').result.current.comments[0].cid).toBe(2);
        expect(renderOrder('asc').result.current.comments[0].cid).toBe(1);
        expect(requestComments).not.toHaveBeenCalled();
    });

    it('places a published comment at the end of the default order and at the front of the newest order', async () => {
        requestComments.mockResolvedValue(page([comment(1)], 1, 1));
        const { result } = renderComments();
        await flush();

        act(() => {
            result.current.addPublishedComment(comment(2));
        });
        expect(result.current.comments.map((item) => item.cid)).toEqual([1, 2]);

        await act(async () => {
            result.current.setSort('desc');
        });
        await flush();
        act(() => {
            result.current.addPublishedComment(comment(3));
        });
        expect(result.current.comments.map((item) => item.cid)).toEqual([3, 1]);
    });

    it('only offers the best answer control on an unresolved bounty the viewer owns', async () => {
        requestComments.mockResolvedValue(page([comment(1)], 1, 1));
        const plain = renderComments();
        await flush();
        expect(plain.result.current.canSelectBest).toBe(false);

        const bounty = renderComments(bountyHole);
        await flush();
        expect(bounty.result.current.canSelectBest).toBe(true);
    });

    it('marks the chosen comment as the best answer and tells the page', async () => {
        requestComments.mockResolvedValue(page([comment(1), comment(2)], 2, 1));
        requestSetBest.mockResolvedValue(undefined);
        const { result, onBestAnswerSelected, onNotice } = renderComments(bountyHole);
        await flush();

        await act(async () => {
            await result.current.handleSetBest(comment(2));
        });

        expect(requestSetBest).toHaveBeenCalledWith(2);
        expect(result.current.comments.find((item) => item.cid === 2)?.reward_good).toBe(1);
        expect(result.current.comments.find((item) => item.cid === 1)?.reward_good).toBe(0);
        expect(onBestAnswerSelected).toHaveBeenCalledTimes(1);
        expect(onNotice).toHaveBeenCalledTimes(1);
    });

    it('reports a failure without marking anything as the best answer', async () => {
        requestComments.mockResolvedValue(page([comment(1)], 1, 1));
        requestSetBest.mockRejectedValue(new Error('指定最佳答案失败'));
        const { result, onBestAnswerSelected, onNotice } = renderComments(bountyHole);
        await flush();

        await act(async () => {
            await result.current.handleSetBest(comment(1));
        });

        expect(result.current.comments[0].reward_good).toBeUndefined();
        expect(onBestAnswerSelected).not.toHaveBeenCalled();
        expect(onNotice).toHaveBeenCalledWith('指定最佳答案失败');
    });

    it('surfaces a failed first page as an error and keeps the list empty', async () => {
        requestComments.mockRejectedValue(new Error('评论加载失败'));
        const { result } = renderComments();
        await flush();

        expect(result.current.error).toBe('评论加载失败');
        expect(result.current.comments).toEqual([]);
        expect(result.current.loading).toBe(false);
    });
});
