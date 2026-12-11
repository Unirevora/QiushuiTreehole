import { InformationRegular, Loading3Regular } from '@mingcute/react/core-regular';
import { memo, type RefObject } from 'react';
import { redirectToTreeholeLogin } from '../api';
import { TextWithHoleIds } from '../components/HoleId';
import { InlineError } from '../components/InlineError';
import { FeedItems, type FeedItemsProps } from '../features/feed/FeedItems';
import { EmptyState, feedEmptyMessage, LoadingRows } from '../features/feed/FeedStates';
import type { PostActions } from '../features/feed/postActions';
import type { DiscussionCache } from '../lib/discussionCache';
import type { ParsedQuery } from '../search';
import type {
    BlockingWordMode,
    BookmarkGroup,
    CommentViewMode,
    FeedMode,
    Hole,
    PostingIdentity,
} from '../types';
import { ICON_SIZE } from '../components/iconSizes';

export interface FeedSectionProps {
    mode: FeedMode;
    mineIdentity?: PostingIdentity;
    postingIdentities: PostingIdentity[];
    identitiesLoading: boolean;
    identitiesError: string;
    activeQuery: ParsedQuery;
    holes: Hole[];
    visibleHoles: Hole[];
    hasMore: boolean;
    loading: boolean;
    feedError: string;
    isSearching: boolean;
    actions: PostActions;
    bookmarkMenuPid: number | null;
    copyMenuPid: number | null;
    bookmarkGroups: BookmarkGroup[];
    bookmarkBusy: boolean;
    likingPids: Set<number>;
    commentViewMode: CommentViewMode;
    expandedCommentPids: Set<number>;
    discussionCache: DiscussionCache;
    highlightTerms: string[];
    blockingWords: string[];
    blockingWordMode: BlockingWordMode;
    feedSentinelRef: RefObject<HTMLDivElement | null>;
    onRetry: () => void;
    onOpenComments: (hole: Hole) => void;
    onCloseInlineComments: (pid: number) => void;
    onUpdateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    onNotice: (message: string) => void;
    onReport: FeedItemsProps['onReport'];
}

export const FeedSection = memo(function FeedSection({
    mode,
    mineIdentity,
    postingIdentities,
    identitiesLoading,
    identitiesError,
    activeQuery,
    holes,
    visibleHoles,
    hasMore,
    loading,
    feedError,
    isSearching,
    actions,
    bookmarkMenuPid,
    copyMenuPid,
    bookmarkGroups,
    bookmarkBusy,
    likingPids,
    commentViewMode,
    expandedCommentPids,
    discussionCache,
    highlightTerms,
    blockingWords,
    blockingWordMode,
    feedSentinelRef,
    onRetry,
    onOpenComments,
    onCloseInlineComments,
    onUpdateHole,
    onNotice,
    onReport,
}: FeedSectionProps) {
    const missingIdentity = mode === 'mine' && !mineIdentity;
    const pending = loading || (missingIdentity && identitiesLoading);
    const blockingError = missingIdentity ? identitiesError : !holes.length ? feedError : '';
    const loginExpired = blockingError.includes('登录');
    let emptyMessage = null;
    if (!pending && !blockingError) {
        if (missingIdentity) emptyMessage = { title: '名帖未至', subtitle: 'No approved posting identities' };
        else if (!visibleHoles.length) emptyMessage = feedEmptyMessage(mode, isSearching);
    }

    return (
        <>
            {activeQuery.hasAdvanced && (
                <div className="query-summary" role="status">
                    <div className="query-chips">
                        {activeQuery.orQueries.length === 1 && (
                            <span className="query-chip neutral">
                                搜索 · <TextWithHoleIds text={activeQuery.baseQuery} barePid />
                            </span>
                        )}
                        {activeQuery.orQueries.length > 1 &&
                            activeQuery.orQueries.map((term) => (
                                <span className="query-chip neutral" key={`o-${term}`}>
                                    或 · <TextWithHoleIds text={term} barePid />
                                </span>
                            ))}
                        {activeQuery.excludes.map((term) => (
                            <span className="query-chip exclude" key={`e-${term}`}>
                                排除 · <TextWithHoleIds text={term} />
                            </span>
                        ))}
                    </div>
                    <span>
                        {visibleHoles.length}/{holes.length} 匹配
                    </span>
                </div>
            )}

            <section className="feed">
                <EmptyState message={emptyMessage} />
                {pending ? (
                    <LoadingRows />
                ) : blockingError ? (
                    <div className="error-state">
                        <InformationRegular size={ICON_SIZE.state} />
                        <strong>
                            <TextWithHoleIds text={blockingError} />
                        </strong>
                        {!missingIdentity && (
                            <button
                                type="button"
                                onClick={loginExpired ? () => redirectToTreeholeLogin() : onRetry}
                            >
                                {loginExpired ? '重新登录' : '重试'}
                            </button>
                        )}
                    </div>
                ) : missingIdentity ? null : (
                    <>
                        {visibleHoles.length > 0 && (
                            <FeedItems
                                actions={actions}
                                visibleHoles={visibleHoles}
                                bookmarkMenuPid={bookmarkMenuPid}
                                copyMenuPid={copyMenuPid}
                                bookmarkGroups={bookmarkGroups}
                                bookmarkBusy={bookmarkBusy}
                                likingPids={likingPids}
                                commentViewMode={commentViewMode}
                                expandedCommentPids={expandedCommentPids}
                                postingIdentities={postingIdentities}
                                discussionCache={discussionCache}
                                highlightTerms={highlightTerms}
                                blockingWords={blockingWords}
                                blockingWordMode={blockingWordMode}
                                onOpenComments={onOpenComments}
                                onCloseInlineComments={onCloseInlineComments}
                                onUpdateHole={onUpdateHole}
                                onNotice={onNotice}
                                onReport={onReport}
                            />
                        )}
                        {visibleHoles.length > 0 && feedError && <InlineError message={feedError} />}
                        {hasMore ? (
                            <div className="infinite-sentinel" ref={feedSentinelRef}>
                                <Loading3Regular size={ICON_SIZE.heading} className="spin" />
                                {visibleHoles.length ? '正在加载更多' : '正在继续查找'}
                            </div>
                        ) : visibleHoles.length ? (
                            <div className="feed-end">
                                <span />
                                已经到底了
                                <span />
                            </div>
                        ) : null}
                    </>
                )}
            </section>
        </>
    );
});
