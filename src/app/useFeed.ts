import type { BlockingFilter } from '../lib/blockingWords';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { fetchFeed } from '../api';
import {
    createFeedBranches,
    describeFeedFailures,
    fetchNextFeedBatch,
    type FeedBranchState,
    type FeedRequestPacingState,
} from '../feedPagination';
import { createFeedFilter, mergeFeedItems } from '../features/feed/feedItemsData';
import type { ParsedQuery } from '../search';
import type { FeedMode, Hole } from '../types';

const PAGE_SIZE = 8;
export function useFeed({
    mode,
    selectedBookmark,
    selectedLabel,
    feedIdentityId,
    activeQuery,
    blocking,
    setBookmarkMenuPid,
    feedViewportRef,
}: {
    mode: FeedMode;
    selectedBookmark?: number;
    selectedLabel?: number;
    feedIdentityId?: number;
    activeQuery: ParsedQuery;
    blocking: BlockingFilter;
    setBookmarkMenuPid: (pid: null) => void;
    feedViewportRef: RefObject<HTMLDivElement | null>;
}) {
    const [holes, setHoles] = useState<Hole[]>([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ hasMore: false, error: '' });
    const [refreshKey, setRefreshKey] = useState(0);
    const feedController = useRef<AbortController | null>(null);
    const feedSentinelRef = useRef<HTMLDivElement>(null);
    const feedBranches = useRef<Map<string, FeedBranchState> | null>(null);
    const feedRequestPacing = useRef<FeedRequestPacingState>({});

    const loadBatch = useCallback(
        async (kind: 'first' | 'more') => {
            if (kind === 'first') {
                feedController.current?.abort();
                feedBranches.current = createFeedBranches(activeQuery.backendQueries);
                setLoading(true);
                setPagination({ hasMore: false, error: '' });
                setHoles([]);
                setBookmarkMenuPid(null);
            } else if (feedController.current) {
                return;
            }
            const controller = new AbortController();
            feedController.current = controller;
            const { signal } = controller;
            try {
                if (!feedBranches.current || (mode === 'mine' && feedIdentityId === undefined)) return;
                const { results, failures, hasMore } = await fetchNextFeedBatch({
                    branches: feedBranches.current,
                    pageSize: PAGE_SIZE,
                    signal,
                    pacing: feedRequestPacing.current,
                    request: (keyword, page) =>
                        fetchFeed({
                            mode,
                            page,
                            limit: PAGE_SIZE,
                            keyword,
                            label: selectedLabel,
                            bookmarkId: selectedBookmark,
                            exclusiveId: feedIdentityId,
                            signal,
                        }),
                });
                if (signal.aborted) return;
                const incoming =
                    results.length === 1
                        ? results[0].result.items
                        : results.flatMap(({ result }) => result.items);
                // A post may have been published since the first page cleared the previous list.
                setHoles((current) => mergeFeedItems(current, incoming));
                setPagination({
                    hasMore,
                    error: describeFeedFailures(failures, kind === 'first' && !results.length),
                });
            } catch (error) {
                if (signal.aborted) return;
                const fallback = kind === 'first' ? '信息流加载失败' : '加载更多失败';
                setPagination({ hasMore: false, error: error instanceof Error ? error.message : fallback });
            } finally {
                if (feedController.current === controller) {
                    feedController.current = null;
                    if (!signal.aborted && kind === 'first') setLoading(false);
                }
            }
        },
        [
            activeQuery.backendQueries,
            feedIdentityId,
            mode,
            selectedBookmark,
            selectedLabel,
            setBookmarkMenuPid,
        ],
    );
    const loadFirstPage = useCallback(() => loadBatch('first'), [loadBatch]);

    useEffect(() => {
        void loadFirstPage();
        return () => feedController.current?.abort();
    }, [loadFirstPage, refreshKey]);

    const filter = useMemo(() => createFeedFilter(activeQuery, blocking), [activeQuery, blocking]);
    const visibleHoles = useMemo(() => filter(holes), [filter, holes]);

    const highlightTerms = useMemo(() => {
        const baseTerms = activeQuery.orQueries.flatMap((query) =>
            query.replace(/^#(?=\d+$)/, '').split(/\s+/),
        );
        return [...new Set(baseTerms.filter(Boolean))];
    }, [activeQuery]);

    useEffect(() => {
        const sentinel = feedSentinelRef.current;
        if (!sentinel || loading || !pagination.hasMore) return;
        // Re-arm on each completed batch, even if every result was a duplicate or hidden.
        let active = true;
        const observer = new IntersectionObserver(
            (entries) => {
                if (!active || !entries.at(-1)?.isIntersecting) return;
                active = false;
                observer.disconnect();
                void loadBatch('more');
            },
            { root: feedViewportRef.current, rootMargin: '480px 0px' },
        );
        observer.observe(sentinel);
        return () => {
            active = false;
            observer.disconnect();
        };
    }, [feedViewportRef, loadBatch, loading, pagination]);

    return {
        holes,
        setHoles,
        hasMore: pagination.hasMore,
        loading,
        setLoading,
        feedError: pagination.error,
        setRefreshKey,
        feedSentinelRef,
        visibleHoles,
        highlightTerms,
        loadFirstPage,
    };
}
