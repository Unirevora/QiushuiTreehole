import { type Dispatch, type SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { createBookmark, deleteBookmark, fetchBookmarks, holeCache, setBookmark } from '../api';
import { withBookmarkState, withoutBookmarkGroup } from '../lib/bookmarks';
import type { BookmarkGroup, FeedMode, Hole } from '../types';

export function useBookmarks({
    mode,
    selectedBookmark,
    setSelectedBookmark,
    setBookmarkMenuPid,
    setHoles,
    updateHole,
    mapOpenHoles,
    setToast,
}: {
    mode: FeedMode;
    selectedBookmark?: number;
    setSelectedBookmark: Dispatch<SetStateAction<number | undefined>>;
    setBookmarkMenuPid: Dispatch<SetStateAction<number | null>>;
    setHoles: Dispatch<SetStateAction<Hole[]>>;
    updateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    mapOpenHoles: (update: (hole: Hole) => Hole) => void;
    setToast: (message: string) => void;
}) {
    const [bookmarkGroups, setBookmarkGroups] = useState<BookmarkGroup[]>([]);
    const [bookmarkBusy, setBookmarkBusy] = useState(false);
    const [bookmarkDeleteTarget, setBookmarkDeleteTarget] = useState<BookmarkGroup | null>(null);

    const view = useRef({ mode, selectedBookmark });
    view.current = { mode, selectedBookmark };

    useEffect(() => {
        let active = true;
        void fetchBookmarks()
            .then((groups) => {
                if (!active) return;
                // A group can be created before the initial list arrives.
                setBookmarkGroups((current) => {
                    const byId = new Map(groups.map((group) => [group.id, group]));
                    for (const group of current) byId.set(group.id, group);
                    return [...byId.values()];
                });
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);

    const addGroup = useCallback(async (name: string) => {
        const group = await createBookmark(name);
        setBookmarkGroups((current) =>
            current.some((item) => item.id === group.id)
                ? current
                : [...current, { ...group, hole_count: group.hole_count ?? 0 }],
        );
        return group;
    }, []);

    // Direct bookmarks, moving to a group and creating a group all use the same follow operation.
    const changeBookmark = useCallback(
        async (hole: Hole, destination?: BookmarkGroup | string) => {
            const previousId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
            const followed = hole.is_follow === 1;
            setBookmarkBusy(true);
            try {
                const creating = typeof destination === 'string';
                const group = creating ? await addGroup(destination) : destination;
                const remove = followed && (!group || (!creating && previousId === group.id));
                const nextId = remove ? undefined : group?.id;
                await setBookmark(hole.pid, group?.id, remove, followed, () => {
                    // Following can succeed even if assigning the new group then fails.
                    updateHole(hole.pid, (current) => withBookmarkState(current, true));
                });
                updateHole(hole.pid, (current) => withBookmarkState(current, !remove, group));
                if (previousId !== nextId) {
                    setBookmarkGroups((current) =>
                        current.map((item) => {
                            if (typeof item.hole_count !== 'number') return item;
                            if (item.id === previousId)
                                return { ...item, hole_count: Math.max(0, item.hole_count - 1) };
                            if (item.id === nextId) return { ...item, hole_count: item.hole_count + 1 };
                            return item;
                        }),
                    );
                }
                // Navigation can finish before this write. Only remove from a currently filtered list.
                const latest = view.current;
                if (
                    latest.mode === 'bookmarks' &&
                    (remove || (latest.selectedBookmark !== undefined && latest.selectedBookmark !== nextId))
                ) {
                    setHoles((current) => current.filter((item) => item.pid !== hole.pid));
                }
                const message = group
                    ? remove
                        ? '已移出收藏夹'
                        : `${creating ? '已创建并保存' : '已保存'}到「${group.bookmark_name}」`
                    : remove
                      ? '已取消收藏'
                      : '已收藏';
                setToast(message);
                setBookmarkMenuPid(null);
            } catch (nextError) {
                setToast(nextError instanceof Error ? nextError.message : '收藏操作失败');
            } finally {
                setBookmarkBusy(false);
            }
        },
        [addGroup, setBookmarkMenuPid, setHoles, setToast, updateHole],
    );

    const createEmptyBookmark = useCallback(
        async (name: string) => {
            setBookmarkBusy(true);
            try {
                await addGroup(name);
                setToast(`已创建收藏夹「${name}」`);
                return true;
            } catch (nextError) {
                setToast(nextError instanceof Error ? nextError.message : '创建收藏夹失败');
                return false;
            } finally {
                setBookmarkBusy(false);
            }
        },
        [addGroup, setToast],
    );

    const deleteBookmarkGroup = useCallback(async () => {
        const group = bookmarkDeleteTarget;
        if (!group || bookmarkBusy) return false;
        setBookmarkBusy(true);
        try {
            await deleteBookmark(group.id);
            setBookmarkGroups((current) => current.filter((item) => item.id !== group.id));
            const detach = (hole: Hole) => withoutBookmarkGroup(hole, group.id);
            holeCache.updateAll(detach);
            setHoles((current) => current.map(detach));
            mapOpenHoles(detach);
            setSelectedBookmark((current) => (current === group.id ? undefined : current));
            setToast(`已删除收藏夹「${group.bookmark_name}」`);
            return true;
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '删除收藏夹失败');
            return false;
        } finally {
            setBookmarkBusy(false);
        }
    }, [bookmarkBusy, bookmarkDeleteTarget, mapOpenHoles, setHoles, setSelectedBookmark, setToast]);

    return {
        bookmarkGroups,
        bookmarkBusy,
        bookmarkDeleteTarget,
        setBookmarkDeleteTarget,
        changeBookmark,
        createEmptyBookmark,
        deleteBookmarkGroup,
    };
}
