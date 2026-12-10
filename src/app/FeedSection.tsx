import {
    InformationRegular,
    LeafRegular,
    Loading3Regular,
    Refresh3Regular,
} from '@mingcute/react/core-regular';
import { memo, type RefObject } from 'react';
import { redirectToTreeholeLogin } from '../api';
import type { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { FeedItems, type FeedItemsProps } from '../features/feed/FeedItems';
import { EmptyState, LoadingRows } from '../features/feed/FeedStates';
import type { PostActions } from '../features/feed/PostCard';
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
import { BackToTop } from './BackToTop';

export interface FeedSectionProps {
    mode: FeedMode;
    mineIdentity?: PostingIdentity;
    postingIdentities: PostingIdentity[];
    identitiesLoading: boolean;
    identitiesError: string;
    accountState: ReturnType<typeof useTreeholeAccount>;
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
    onRefresh: () => void;
    onSelectMineIdentity: (id: number) => void;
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
    accountState,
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
    onRefresh,
    onSelectMineIdentity,
    onRetry,
    onOpenComments,
    onCloseInlineComments,
    onUpdateHole,
    onNotice,
    onReport,
}: FeedSectionProps) {
    const loginExpired = feedError.includes('登录');

    return (
        <>
            <div className="feed-heading">
                <div className="feed-heading-title">
                    <h1>
                        {mode === 'mine'
                            ? mineIdentity
                                ? `${mineIdentity.exclusive_id}发布的`
                                : '我的'
                            : mode === 'latest'
                              ? '最新树洞'
                              : mode === 'bounty'
                                ? '悬赏树洞'
                                : '我的关注'}
                    </h1>
                    {mode === 'bounty' && (
                        <span className="leaf-balance" role="status" title={accountState.error || undefined}>
                            <LeafRegular size={16} aria-hidden="true" />
                            {accountState.account?.leafBalance ?? (accountState.loading ? '…' : '—')} 树叶
                        </span>
                    )}
                    {mode === 'mine' && postingIdentities.length > 1 && (
                        <select
                            className="mine-identity-picker"
                            aria-label="切换发布昵称"
                            value={mineIdentity?.id}
                            onChange={(event) => onSelectMineIdentity(Number(event.currentTarget.value))}
                        >
                            {postingIdentities.map((identity) => (
                                <option key={identity.id} value={identity.id}>
                                    {identity.exclusive_id}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
                <button type="button" className="feed-refresh-button" onClick={onRefresh}>
                    <Refresh3Regular size={16} />
                    刷新
                </button>
            </div>

            {activeQuery.hasAdvanced && (
                <div className="query-summary" role="status">
                    <div className="query-chips">
                        {activeQuery.orQueries.length === 1 && (
                            <span className="query-chip neutral">搜索 · {activeQuery.baseQuery}</span>
                        )}
                        {activeQuery.orQueries.length > 1 &&
                            activeQuery.orQueries.map((term) => (
                                <span className="query-chip neutral" key={`o-${term}`}>
                                    或 · {term}
                                </span>
                            ))}
                        {activeQuery.excludes.map((term) => (
                            <span className="query-chip exclude" key={`e-${term}`}>
                                排除 · {term}
                            </span>
                        ))}
                    </div>
                    <span>
                        {visibleHoles.length}/{holes.length} 匹配
                    </span>
                </div>
            )}

            <section className="feed" aria-live="polite">
                {loading || (mode === 'mine' && identitiesLoading && !mineIdentity) ? (
                    <LoadingRows />
                ) : mode === 'mine' && !mineIdentity ? (
                    <EmptyState
                        mode={mode}
                        searching={false}
                        message={identitiesError || '暂无审核通过的昵称'}
                    />
                ) : feedError && !holes.length ? (
                    <div className="error-state">
                        <InformationRegular size={22} />
                        <strong>{feedError}</strong>
                        <button
                            type="button"
                            onClick={loginExpired ? () => redirectToTreeholeLogin() : onRetry}
                        >
                            {loginExpired ? '重新登录' : '重试'}
                        </button>
                    </div>
                ) : visibleHoles.length ? (
                    <>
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
                        {feedError && (
                            <div className="inline-error">
                                <InformationRegular size={18} />
                                {feedError}
                            </div>
                        )}
                        {hasMore ? (
                            <div className="infinite-sentinel" ref={feedSentinelRef}>
                                <Loading3Regular size={17} className="spin" />
                                正在加载更多
                            </div>
                        ) : (
                            <div className="feed-end">
                                <span />
                                已经到底了
                                <span />
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <EmptyState mode={mode} searching={isSearching} />
                        {hasMore && (
                            <div className="infinite-sentinel" ref={feedSentinelRef}>
                                <Loading3Regular size={17} className="spin" />
                                正在继续查找
                            </div>
                        )}
                    </>
                )}
            </section>

            <BackToTop />
        </>
    );
});
