import type { BlockingFilter } from '../../lib/blockingWords';
import { memo, useCallback, useMemo } from 'react';
import type { DiscussionCache } from '../../lib/discussionCache';
import type { BookmarkGroup, CommentViewMode, Hole, PostingIdentity } from '../../types';
import { CommentsPanel } from '../comments/CommentsPanel';
import { PostCard, type PostCardProps } from './PostCard';
import type { PostActions } from './postActions';
import type { BrowsingPreferences } from '../settings/useBrowsingPreferences';

const NO_GROUPS: BookmarkGroup[] = [];

interface InlineComments {
    thread: BrowsingPreferences['thread'];
    identities: PostingIdentity[];
    cache: DiscussionCache;
    onCloseInlineComments: (pid: number) => void;
    onUpdateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    onNotice: (message: string) => void;
}

type FeedRowProps = Omit<PostCardProps, 'onOpenComments'> & {
    inline?: InlineComments;
    onOpenComments: (hole: Hole) => void;
};

const FeedRow = memo(function FeedRow({ inline, onOpenComments, ...row }: FeedRowProps) {
    const { hole, onReport, actions } = row;
    const openComments = useCallback(() => onOpenComments(hole), [hole, onOpenComments]);

    return (
        <>
            <PostCard {...row} className="glass-surface" onOpenComments={openComments} />
            {inline && (
                <CommentsPanel
                    thread={inline.thread}
                    hole={hole}
                    displayMode="inline"
                    identities={inline.identities}
                    cache={inline.cache}
                    onClose={() => inline.onCloseInlineComments(hole.pid)}
                    onCommentPublished={() =>
                        inline.onUpdateHole(hole.pid, (item) => ({ ...item, reply: item.reply + 1 }))
                    }
                    onBestAnswerSelected={() => {
                        row.blocking.recordCompletedBounty?.(hole.pid);
                        inline.onUpdateHole(hole.pid, (item) => ({ ...item, has_reward_good: 1 }));
                    }}
                    onNotice={inline.onNotice}
                    onReport={onReport}
                    onPid={(pid) => void actions.openHoleDetails(pid, hole)}
                />
            )}
        </>
    );
});

export interface FeedItemsProps {
    browsing: BrowsingPreferences;
    actions: PostActions;
    visibleHoles: Hole[];
    bookmarkMenuPid: number | null;
    copyMenuPid: number | null;
    bookmarkGroups: BookmarkGroup[];
    isBookmarking: (pid?: number) => boolean;
    isLiking: (pid: number) => boolean;
    commentViewMode: CommentViewMode;
    expandedCommentPids: Set<number>;
    postingIdentities: PostingIdentity[];
    discussionCache: DiscussionCache;
    highlightTerms: string[];
    blocking: BlockingFilter;
    onOpenComments: FeedRowProps['onOpenComments'];
    onCloseInlineComments: InlineComments['onCloseInlineComments'];
    onUpdateHole: InlineComments['onUpdateHole'];
    onNotice: InlineComments['onNotice'];
    onReport: FeedRowProps['onReport'];
}

export const FeedItems = memo(function FeedItems({
    browsing,
    actions,
    visibleHoles,
    bookmarkMenuPid,
    copyMenuPid,
    bookmarkGroups,
    isBookmarking,
    isLiking,
    commentViewMode,
    expandedCommentPids,
    postingIdentities,
    discussionCache,
    highlightTerms,
    blocking,
    onOpenComments,
    onCloseInlineComments,
    onUpdateHole,
    onNotice,
    onReport,
}: FeedItemsProps) {
    const inline = useMemo(
        () => ({
            thread: browsing.thread,
            identities: postingIdentities,
            cache: discussionCache,
            onCloseInlineComments,
            onUpdateHole,
            onNotice,
        }),
        [browsing.thread, postingIdentities, discussionCache, onCloseInlineComments, onUpdateHole, onNotice],
    );
    return visibleHoles.map((hole) => (
        <FeedRow
            key={hole.pid}
            actions={actions}
            hole={hole}
            album={browsing.imageLayout === 'album'}
            showTags={browsing.showTags}
            collapsedLines={browsing.collapsedLines}
            openCommentsOnCardClick={browsing.openCommentsOnCardClick}
            onReport={onReport}
            bookmarkOpen={bookmarkMenuPid === hole.pid}
            copyOpen={copyMenuPid === hole.pid}
            bookmarkGroups={bookmarkMenuPid === hole.pid ? bookmarkGroups : NO_GROUPS}
            bookmarkBusy={isBookmarking(hole.pid)}
            groupBusy={bookmarkMenuPid === hole.pid && isBookmarking()}
            praiseBusy={isLiking(hole.pid)}
            inline={commentViewMode === 'inline' && expandedCommentPids.has(hole.pid) ? inline : undefined}
            highlightTerms={highlightTerms}
            blocking={blocking}
            onOpenComments={onOpenComments}
        />
    ));
});
