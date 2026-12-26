import { useMemo, type ComponentProps } from 'react';
import { HoleRow } from './HoleRow';
import type { PostActions } from './postActions';

type WiredAction =
    | 'onOpenBookmarkMenu'
    | 'onChangeBookmark'
    | 'onOpenCopyMenu'
    | 'onCopy'
    | 'onTogglePraise'
    | 'onCopyPid'
    | 'onOpenReferencedHole';

export type PostCardProps = Omit<ComponentProps<typeof HoleRow>, WiredAction> & {
    actions: PostActions;
};

/** Collects the stable controller callbacks a memoized card needs, so rows keep their identity. */
export function usePostActions(controller: PostActions): PostActions {
    const {
        setBookmarkMenuPid,
        setCopyMenuPid,
        copyHole,
        changeBookmark,
        togglePraiseFor,
        copyPid,
        openHoleDetails,
    } = controller;
    return useMemo(
        () => ({
            setBookmarkMenuPid,
            setCopyMenuPid,
            copyHole,
            changeBookmark,
            togglePraiseFor,
            copyPid,
            openHoleDetails,
        }),
        [
            copyHole,
            copyPid,
            changeBookmark,
            openHoleDetails,
            setBookmarkMenuPid,
            setCopyMenuPid,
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
            onChangeBookmark: (destination?: Parameters<PostActions['changeBookmark']>[1]) =>
                void actions.changeBookmark(hole, destination),
            onTogglePraise: () => void actions.togglePraiseFor(hole),
            onCopyPid: (pid: number) => void actions.copyPid(pid),
            onOpenReferencedHole: (pid: number) => void actions.openHoleDetails(pid, hole),
        }),
        [actions, hole],
    );

    return <HoleRow {...row} {...handlers} />;
}
