import { InformationRegular, Loading3Regular } from '../components/icons';
import { memo, type RefObject } from 'react';
import { redirectToTreeholeLogin } from '../api';
import { TextWithHoleIds } from '../components/HoleId';
import { InlineError } from '../components/InlineError';
import { FeedItems, type FeedItemsProps } from '../features/feed/FeedItems';
import { EmptyState, feedEmptyMessage, LoadingRows } from '../features/feed/FeedStates';
import type { ParsedQuery } from '../search';
import type { FeedMode, Hole, PostingIdentity } from '../types';
import { ICON_SIZE } from '../components/iconSizes';

interface FeedSectionProps extends FeedItemsProps {
    mode: FeedMode;
    mineIdentity?: PostingIdentity;
    identitiesLoading: boolean;
    identitiesError: string;
    activeQuery: ParsedQuery;
    holes: Hole[];
    hasMore: boolean;
    loading: boolean;
    feedError: string;
    isSearching: boolean;
    feedSentinelRef: RefObject<HTMLDivElement | null>;
    onRetry: () => void;
}

export const FeedSection = memo(function FeedSection({
    mode,
    mineIdentity,
    identitiesLoading,
    identitiesError,
    activeQuery,
    holes,
    hasMore,
    loading,
    feedError,
    isSearching,
    feedSentinelRef,
    onRetry,
    ...items
}: FeedSectionProps) {
    const { visibleHoles, browsing } = items;
    const missingIdentity = mode === 'mine' && !mineIdentity;
    const pending = loading || (missingIdentity && identitiesLoading);
    const noResults = !visibleHoles.length && !hasMore;
    const blockingError = missingIdentity ? identitiesError : noResults ? feedError : '';
    const loginExpired = blockingError.includes('登录');
    let emptyMessage = null;
    if (!pending && !blockingError) {
        if (missingIdentity) emptyMessage = { title: '名帖未至', subtitle: 'No approved posting identities' };
        else if (noResults) emptyMessage = feedEmptyMessage(mode, isSearching);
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

            <section className="feed" data-density={browsing.density}>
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
                        {visibleHoles.length > 0 && <FeedItems {...items} />}
                        {feedError && <InlineError message={feedError} />}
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
