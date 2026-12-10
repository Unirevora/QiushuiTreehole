import { useMemo, type ComponentProps } from 'react';
import type { AppController } from '../../app/useAppController';
import { HoleRow } from './HoleRow';

type WiredAction =
    | 'onOpenBookmarkMenu'
    | 'onToggleBookmarkDirect'
    | 'onOpenCopyMenu'
    | 'onToggleBookmark'
    | 'onCreateBookmark'
    | 'onCopy'
    | 'onTogglePraise'
    | 'onCopyPid'
    | 'onOpenReferencedHole';

export type PostActions = Pick<
    AppController,
    | 'setBookmarkMenuPid'
    | 'setCopyMenuPid'
    | 'copyHole'
    | 'toggleBookmarkDirect'
    | 'toggleBookmarkFor'
    | 'createBookmarkFor'
    | 'togglePraiseFor'
    | 'copyPid'
    | 'openReferencedPid'
>;

export type PostCardProps = Omit<ComponentProps<typeof HoleRow>, WiredAction> & {
    actions: PostActions;
};

/** Collects the stable controller callbacks a memoized card needs, so rows keep their identity. */
export function usePostActions<T extends PostActions>(controller: T): PostActions {
    const {
        setBookmarkMenuPid,
        setCopyMenuPid,
        copyHole,
        toggleBookmarkDirect,
        toggleBookmarkFor,
        createBookmarkFor,
        togglePraiseFor,
        copyPid,
        openReferencedPid,
    } = controller;
    return useMemo(
        () => ({
            setBookmarkMenuPid,
            setCopyMenuPid,
            copyHole,
            toggleBookmarkDirect,
            toggleBookmarkFor,
            createBookmarkFor,
            togglePraiseFor,
            copyPid,
            openReferencedPid,
        }),
        [
            copyHole,
            copyPid,
            createBookmarkFor,
            openReferencedPid,
            setBookmarkMenuPid,
            setCopyMenuPid,
            toggleBookmarkDirect,
            toggleBookmarkFor,
            togglePraiseFor,
        ],
    );
}

export function PostCard({ actions, ...row }: PostCardProps) {
    const { hole } = row;
    const handlers = useMemo(
        () => ({
            onOpenCopyMenu: () => {
                actions.setBookmarkMenuPid(null);
                actions.setCopyMenuPid((current) => (current === hole.pid ? null : hole.pid));
            },
            onCopy: (includeComments: boolean) => {
                actions.setCopyMenuPid(null);
                void actions.copyHole(hole, includeComments);
            },
            onOpenBookmarkMenu: () => {
                actions.setCopyMenuPid(null);
                actions.setBookmarkMenuPid((current) => (current === hole.pid ? null : hole.pid));
            },
            onToggleBookmarkDirect: () => void actions.toggleBookmarkDirect(hole),
            onToggleBookmark: (group: Parameters<PostActions['toggleBookmarkFor']>[1]) =>
                void actions.toggleBookmarkFor(hole, group),
            onCreateBookmark: (name: string) => void actions.createBookmarkFor(hole, name),
            onTogglePraise: () => void actions.togglePraiseFor(hole),
            onCopyPid: (pid: number) => void actions.copyPid(pid),
            onOpenReferencedHole: (pid: number) => void actions.openReferencedPid(pid, hole),
        }),
        [actions, hole],
    );

    return <HoleRow {...row} {...handlers} />;
}
