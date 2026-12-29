import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type RefObject,
    type SetStateAction,
} from 'react';
import { fetchFeed } from '../api';
import {
    createFeedBranches,
    describeFeedFailures,
    fetchNextFeedBatch,
    type FeedBranchState,
    type FeedRequestPacingState,
} from '../feedPagination';
import { createFeedFilter, mergeFeedItems } from '../features/feed/feedItemsData';
import type { BlockingFilter } from '../lib/blockingWords';
import type { ParsedQuery } from '../search';
import type { FeedMode, Hole } from '../types';

const PAGE_SIZE = 8;
const EMPTY: Hole[] = [];

interface FeedSource {
    mode: FeedMode;
    bookmarkId?: number;
    label?: number;
    exclusiveId?: number;
    query: ParsedQuery;
}

function isHome(source: FeedSource) {
    return source.mode === 'latest' && !source.label && !source.bookmarkId && !source.query.source;
}

interface FeedPage {
    source: FeedSource;
    holes: Hole[];
    published?: Hole;
    pagination?: { hasMore: boolean; error: string };
}

function initialPage(source: FeedSource, holes = EMPTY): FeedPage {
    return { source, holes };
}

export function useFeed({
    mode,
    selectedBookmark,
    selectedLabel,
    feedIdentityId,
    activeQuery,
    blocking,
    onReset,
    feedViewportRef,
}: {
    mode: FeedMode;
    selectedBookmark?: number;
    selectedLabel?: number;
    feedIdentityId?: number;
    activeQuery: ParsedQuery;
    blocking: BlockingFilter;
    onReset: () => void;
    feedViewportRef: RefObject<HTMLDivElement | null>;
}) {
    const source = useMemo(
        () => ({
            mode,
            bookmarkId: selectedBookmark,
            label: selectedLabel,
            exclusiveId: feedIdentityId,
            query: activeQuery,
        }),
        [mode, selectedBookmark, selectedLabel, feedIdentityId, activeQuery],
    );
    const [page, setPage] = useState(() => initialPage(source));
    // Never filter or render old results using a new query, even before its effect runs.
    const { holes, pagination } = page.source === source ? page : initialPage(source);
    const hasMore = pagination?.hasMore ?? false;
    const feedController = useRef<AbortController | null>(null);
    const feedSentinelRef = useRef<HTMLDivElement>(null);
    const feedBranches = useRef<Map<string, FeedBranchState> | null>(null);
    const pacing = useRef<FeedRequestPacingState>({});

    const setHoles = useCallback((update: SetStateAction<Hole[]>) => {
        setPage((current) => {
            const next = typeof update === 'function' ? update(current.holes) : update;
            return next === current.holes ? current : { ...current, holes: next };
        });
    }, []);

    const prependPublished = useCallback((hole: Hole) => {
        setPage((current) =>
            isHome(current.source)
                ? { ...current, holes: [hole, ...current.holes.filter((item) => item.pid !== hole.pid)] }
                : { ...current, published: hole },
        );
    }, []);

    const loadBatch = useCallback(
        async (kind: 'first' | 'more') => {
            const first = kind === 'first';
            if (first) {
                feedController.current?.abort();
                onReset();
                if (source.mode === 'mine' && source.exclusiveId === undefined) {
                    feedBranches.current = null;
                    setPage({ source, holes: EMPTY, pagination: { hasMore: false, error: '' } });
                    return;
                }
                feedBranches.current = createFeedBranches(source.query.backendQueries);
                // Publishing from a search switches back to the home feed. Its first
                // server response may not include the newly created post yet.
                setPage((current) =>
                    initialPage(source, current.published && isHome(source) ? [current.published] : EMPTY),
                );
            } else if (feedController.current) return;
            const branches = feedBranches.current;
            if (!branches) return;
            const controller = new AbortController();
            feedController.current = controller;
            const { signal } = controller;
            try {
                const { mode, label, bookmarkId, exclusiveId } = source;
                const { results, failures, hasMore } = await fetchNextFeedBatch({
                    branches,
                    signal,
                    pacing: pacing.current,
                    request: (keyword, page) =>
                        fetchFeed({
                            mode,
                            page,
                            limit: PAGE_SIZE,
                            keyword,
                            label,
                            bookmarkId,
                            exclusiveId,
                            signal,
                        }),
                });
                if (signal.aborted) return;
                const incoming =
                    results.length === 1
                        ? results[0].result.items
                        : results.flatMap(({ result }) => result.items);
                const error = describeFeedFailures(failures, first && !results.length);
                setPage((current) => ({
                    ...current,
                    holes: mergeFeedItems(current.holes, incoming),
                    pagination: { hasMore, error },
                }));
            } catch (failure) {
                if (signal.aborted) return;
                const fallback = first ? '信息流加载失败' : '加载更多失败';
                const error = failure instanceof Error ? failure.message : fallback;
                setPage((current) => ({ ...current, pagination: { hasMore: false, error } }));
            } finally {
                if (feedController.current === controller) feedController.current = null;
            }
        },
        [source, onReset],
    );
    const loadFirstPage = useCallback(() => loadBatch('first'), [loadBatch]);

    useEffect(() => {
        void loadFirstPage();
        return () => feedController.current?.abort();
    }, [loadFirstPage]);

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
        if (!sentinel || !hasMore) return;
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
    }, [feedViewportRef, loadBatch, hasMore, pagination]);

    return {
        holes,
        setHoles,
        prependPublished,
        hasMore,
        loading: !pagination,
        feedError: pagination?.error ?? '',
        feedSentinelRef,
        visibleHoles,
        highlightTerms,
        loadFirstPage,
    };
}
