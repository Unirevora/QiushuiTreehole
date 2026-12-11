import { memo, useCallback } from 'react';
import type { DiscussionCache } from '../../lib/discussionCache';
import type { BlockingWordMode, BookmarkGroup, CommentViewMode, Hole, PostingIdentity } from '../../types';
import { CommentsPanel } from '../comments/CommentsPanel';
import { PostCard, type PostCardProps } from './PostCard';
import type { PostActions } from './postActions';

type FeedRowProps = Omit<PostCardProps, 'actions' | 'onOpenComments' | 'collapsedLines'> & {
    actions: PostActions;
    inlineOpen: boolean;
    identities: PostingIdentity[];
    cache: DiscussionCache;
    onOpenComments: (hole: Hole) => void;
    onCloseInlineComments: (pid: number) => void;
    onUpdateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    onNotice: (message: string) => void;
};

const FeedRow = memo(function FeedRow({
    actions,
    inlineOpen,
    identities,
    cache,
    onOpenComments,
    onCloseInlineComments,
    onUpdateHole,
    onNotice,
    ...row
}: FeedRowProps) {
    const { hole, onReport } = row;
    const openComments = useCallback(() => onOpenComments(hole), [hole, onOpenComments]);
    const openReference = useCallback(
        (pid: number) => void actions.openReferencedPid(pid, hole),
        [actions, hole],
    );
    const closeComments = useCallback(
        () => onCloseInlineComments(hole.pid),
        [hole.pid, onCloseInlineComments],
    );
    const commentPublished = useCallback(
        () => onUpdateHole(hole.pid, (item) => ({ ...item, reply: item.reply + 1 })),
        [hole.pid, onUpdateHole],
    );
    const bestAnswerSelected = useCallback(
        () => onUpdateHole(hole.pid, (item) => ({ ...item, has_reward_good: 1 })),
        [hole.pid, onUpdateHole],
    );

    return (
        <>
            <PostCard {...row} className="glass-surface" actions={actions} onOpenComments={openComments} />
            {inlineOpen && (
                <CommentsPanel
                    hole={hole}
                    displayMode="inline"
                    identities={identities}
                    cache={cache}
                    onClose={closeComments}
                    onCommentPublished={commentPublished}
                    onBestAnswerSelected={bestAnswerSelected}
                    onNotice={onNotice}
                    onReport={onReport}
                    onPid={openReference}
                />
            )}
        </>
    );
});

export interface FeedItemsProps {
    actions: PostActions;
    visibleHoles: Hole[];
    bookmarkMenuPid: number | null;
    copyMenuPid: number | null;
    bookmarkGroups: BookmarkGroup[];
    bookmarkBusy: boolean;
    likingPids: Set<number>;
    commentViewMode: CommentViewMode;
    expandedCommentPids: Set<number>;
    postingIdentities: PostingIdentity[];
    discussionCache: DiscussionCache;
    highlightTerms: string[];
    blockingWords: string[];
    blockingWordMode: BlockingWordMode;
    onOpenComments: FeedRowProps['onOpenComments'];
    onCloseInlineComments: FeedRowProps['onCloseInlineComments'];
    onUpdateHole: FeedRowProps['onUpdateHole'];
    onNotice: FeedRowProps['onNotice'];
    onReport: FeedRowProps['onReport'];
}

export const FeedItems = memo(function FeedItems({
    actions,
    visibleHoles,
    bookmarkMenuPid,
    copyMenuPid,
    bookmarkGroups,
    bookmarkBusy,
    likingPids,
    commentViewMode,
    expandedCommentPids,
    postingIdentities,
    discussionCache,
    highlightTerms,
    blockingWords,
    blockingWordMode,
    onOpenComments,
    onCloseInlineComments,
    onUpdateHole,
    onNotice,
    onReport,
}: FeedItemsProps) {
    return visibleHoles.map((hole) => (
        <FeedRow
            key={hole.pid}
            actions={actions}
            hole={hole}
            onReport={onReport}
            bookmarkOpen={bookmarkMenuPid === hole.pid}
            copyOpen={copyMenuPid === hole.pid}
            bookmarkGroups={bookmarkGroups}
            bookmarkBusy={bookmarkBusy}
            praiseBusy={likingPids.has(hole.pid)}
            inlineOpen={commentViewMode === 'inline' && expandedCommentPids.has(hole.pid)}
            identities={postingIdentities}
            cache={discussionCache}
            highlightTerms={highlightTerms}
            blockingWords={blockingWords}
            blockingWordMode={blockingWordMode}
            onOpenComments={onOpenComments}
            onCloseInlineComments={onCloseInlineComments}
            onUpdateHole={onUpdateHole}
            onNotice={onNotice}
        />
    ));
});
