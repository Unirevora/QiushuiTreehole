// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { chapiRequest } from '../api/transport';
import type { BookmarkGroup, FeedMode, Hole } from '../types';
import { useBookmarks } from './useBookmarks';

// Exercise the real follow-then-move sequence, stubbing only the transport.
vi.mock('../api', () => import('../api/bookmarks'));
vi.mock('../api/demo', () => ({ isDemo: false }));
vi.mock('../api/transport', () => ({ chapiRequest: vi.fn() }));

const request = vi.mocked(chapiRequest);
const hole: Hole = { pid: 8, text: '树洞', type: 'text', timestamp: 1, likenum: 4, reply: 0, is_follow: 0 };
const first = { id: 1, bookmark_name: '待读', hole_count: 2 };
const second = { id: 2, bookmark_name: '已读', hole_count: 0 };
type View = { mode: FeedMode; selectedBookmark?: number };

async function renderBookmarks(initial = hole, initialProps: View = { mode: 'latest' }) {
    request.mockReset().mockResolvedValueOnce([first, second]);
    const setToast = vi.fn();
    const { result, rerender } = renderHook(
        (view: View) => {
            const [holes, setHoles] = useState([initial]);
            const bookmarks = useBookmarks({
                ...view,
                setHoles,
                updateHole: (pid, update) =>
                    setHoles((items) => items.map((item) => (item.pid === pid ? update(item) : item))),
                setSelectedBookmark: vi.fn(),
                setBookmarkMenuPid: vi.fn(),
                mapOpenHoles: vi.fn(),
                setToast,
            });
            return { ...bookmarks, holes };
        },
        { initialProps },
    );
    await act(async () => {});
    const change = (group?: BookmarkGroup | string) =>
        result.current.changeBookmark(result.current.holes[0], group);
    const counts = () => result.current.bookmarkGroups.map((group) => group.hole_count);
    return { result, rerender, change, counts, setToast };
}

it('changes the total only when following or unfollowing and counts each move once', async () => {
    const { result, change, counts } = await renderBookmarks();
    await act(() => change());
    expect(result.current.holes[0]).toMatchObject({ is_follow: 1, likenum: 5 });
    expect(counts()).toEqual([2, 0]);
    await act(() => change(first));
    expect(counts()).toEqual([3, 0]);
    await act(() => change(second));
    expect(result.current.holes[0]).toMatchObject({ likenum: 5, attention_info: { bookmark_id: 2 } });
    expect(counts()).toEqual([2, 1]);
    await act(() => change(second));
    expect(result.current.holes[0]).toMatchObject({ is_follow: 0, likenum: 4 });
    expect(counts()).toEqual([2, 0]);
});

it('allows independent posts concurrently but blocks duplicate clicks and conflicting group edits', async () => {
    const { result, change, counts } = await renderBookmarks();
    let finish!: () => void;
    request.mockClear().mockReturnValueOnce(
        new Promise<void>((resolve) => {
            finish = resolve;
        }),
    );
    let pending!: Promise<void>;
    await act(async () => {
        pending = change(first);
        await change(first);
        await result.current.changeBookmark({ ...hole, pid: 9 }, second);
        expect(await result.current.createEmptyBookmark('忙碌中')).toBe(false);
    });
    expect(request).toHaveBeenCalledTimes(3);
    expect(result.current.isBookmarking(8)).toBe(true);
    expect(result.current.isBookmarking(9)).toBe(false);
    expect(result.current.bookmarkBusy).toBe(true);
    await act(async () => {
        finish();
        await pending;
    });
    expect(result.current.bookmarkBusy).toBe(false);
    expect(counts()).toEqual([3, 1]);
});

it('serializes group creation from post menus with other group and membership changes', async () => {
    const { result, change } = await renderBookmarks();
    const other = { ...hole, pid: 9 };
    request.mockClear().mockResolvedValueOnce(3);
    await act(async () => {
        const pending = change('归档');
        await Promise.all([
            result.current.changeBookmark(other, '归档'),
            result.current.changeBookmark(other, first),
            result.current.createEmptyBookmark('归档'),
            pending,
        ]);
    });
    expect(request.mock.calls.map(([path]) => path.split('/').pop())).toEqual([
        'add',
        'attention',
        'attention_update',
    ]);
    expect(result.current.bookmarkGroups.map((group) => group.id)).toEqual([1, 2, 3]);
    expect(result.current.bookmarkBusy).toBe(false);
});

it('retains the successful follow and empty new group if assigning the group fails', async () => {
    const { result, change, counts, setToast } = await renderBookmarks();
    request
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('移动失败'));
    await act(() => change('归档'));
    expect(setToast).toHaveBeenCalledWith('移动失败');
    expect(result.current.bookmarkBusy).toBe(false);
    expect(result.current.holes[0]).toMatchObject({ is_follow: 1, likenum: 5 });
    expect(result.current.holes[0].bookmark).toBeUndefined();
    expect(counts()).toEqual([2, 0, 0]);
    request.mockClear();
    await act(() => change(result.current.bookmarkGroups[2]));
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toMatch(/\/attention_update$/);
    expect(result.current.holes[0].likenum).toBe(5);
    expect(counts()).toEqual([2, 0, 1]);
});

it('keeps the post when a move finishes after navigation to the destination group', async () => {
    const { result, rerender, change } = await renderBookmarks(
        { ...hole, is_follow: 1, attention_info: { bookmark_id: first.id } },
        { mode: 'bookmarks', selectedBookmark: first.id },
    );
    let finish!: () => void;
    request.mockReturnValueOnce(
        new Promise<void>((resolve) => {
            finish = resolve;
        }),
    );
    let pending!: Promise<void>;
    act(() => {
        pending = change(second);
    });
    rerender({ mode: 'bookmarks', selectedBookmark: second.id });
    await act(async () => {
        finish();
        await pending;
    });
    expect(result.current.holes[0].bookmark?.bookmark?.id).toBe(second.id);
    await act(() => change(first));
    expect(result.current.holes).toEqual([]);
});
