import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBookmarks, fetchPostingIdentities, fetchTags, holeCache, toggleHolePraise } from '../api';
import { usePostClipboard } from '../features/feed/usePostClipboard';
import { readPreference, writePreference } from '../lib/preferences';
import { parseQuery, type ParsedQuery } from '../search';
import type { FeedMode, Hole, PostingIdentity, TagNode } from '../types';
import { useBlockingWords } from './useBlockingWords';
import { useBookmarks } from './useBookmarks';
import { useDiscussionNavigation } from './useDiscussionNavigation';
import { useFeed } from './useFeed';
import { useTheme } from './useTheme';
import { useToast } from './useToast';
import { useUnreadNotifications } from './useUnreadNotifications';

const SEARCH_HISTORY_LIMIT = 8;

function loadSearchHistory() {
    try {
        const stored = JSON.parse(readPreference('search-history') ?? '[]');
        return Array.isArray(stored)
            ? stored
                  .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
                  .slice(0, SEARCH_HISTORY_LIMIT)
            : [];
    } catch {
        return [];
    }
}

export function useAppController() {
    const [mode, setMode] = useState<FeedMode>('latest');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeQuery, setActiveQuery] = useState<ParsedQuery>(() => parseQuery(''));
    const [recentSearches, setRecentSearches] = useState<string[]>(loadSearchHistory);
    const [selectedLabel, setSelectedLabel] = useState<number | undefined>();
    const [selectedBookmark, setSelectedBookmark] = useState<number | undefined>();
    const [tags, setTags] = useState<TagNode[]>([]);
    const [postingIdentities, setPostingIdentities] = useState<PostingIdentity[]>([]);
    const [identitiesLoading, setIdentitiesLoading] = useState(true);
    const [identitiesError, setIdentitiesError] = useState('');
    const [mineIdentityId, setMineIdentityId] = useState<number>();
    const mineIdentity =
        postingIdentities.find((identity) => identity.id === mineIdentityId) ?? postingIdentities[0];
    const feedIdentityId = mode === 'mine' ? mineIdentity?.id : undefined;
    const [bookmarkMenuPid, setBookmarkMenuPid] = useState<number | null>(null);
    const [copyMenuPid, setCopyMenuPid] = useState<number | null>(null);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [likingPids, setLikingPids] = useState<Set<number>>(() => new Set());
    const likingPidsRef = useRef<Set<number>>(new Set());
    const searchRef = useRef<HTMLInputElement>(null);
    const feedViewportRef = useRef<HTMLDivElement>(null);
    const resetFeedScroll = useCallback(() => {
        feedViewportRef.current?.scrollTo({ top: 0 });
    }, []);

    const { themeMode, cycleTheme } = useTheme();
    const { toast, setToast } = useToast();
    const { copyHole, copyPid } = usePostClipboard(setToast);
    const { unreadNotifications, refreshUnreadCount } = useUnreadNotifications();
    const { blocking, blockingWordsOpen, setBlockingWordsOpen, blockingWordsBusy, saveBlockingWords } =
        useBlockingWords(setToast);

    const {
        holes,
        setHoles,
        page,
        hasMore,
        loading,
        setLoading,
        feedError,
        setRefreshKey,
        feedSentinelRef,
        visibleHoles,
        highlightTerms,
        loadFirstPage,
    } = useFeed({
        mode,
        selectedBookmark,
        selectedLabel,
        feedIdentityId,
        activeQuery,
        blocking,
        setBookmarkMenuPid,
        feedViewportRef,
    });

    const {
        commentViewMode,
        selectedHole,
        setSelectedHole,
        detailStack,
        discussionCache,
        detailLoadingPid,
        expandedCommentPids,
        toggleCommentView,
        openComments,
        closeInlineComments,
        closeHoleDetails,
        goBackInHoleDetails,
        openHoleDetails,
        resetDiscussions,
        mapOpenHoles,
        currentDetailHole,
    } = useDiscussionNavigation({ holes, blocking, setToast });

    const updateHole = useCallback(
        (pid: number, updater: (hole: Hole) => Hole) => {
            setHoles((current) =>
                current.map((hole) => {
                    if (hole.pid !== pid) return hole;
                    const next = updater(hole);
                    holeCache.write(next);
                    return next;
                }),
            );
            mapOpenHoles((hole) => {
                if (hole.pid !== pid) return hole;
                const next = updater(hole);
                holeCache.write(next);
                return next;
            });
        },
        [mapOpenHoles, setHoles],
    );

    const {
        bookmarkGroups,
        setBookmarkGroups,
        bookmarkBusy,
        bookmarkDeleteTarget,
        setBookmarkDeleteTarget,
        toggleBookmarkFor,
        toggleBookmarkDirect,
        createBookmarkFor,
        createEmptyBookmark,
        deleteBookmarkGroup,
    } = useBookmarks({
        mode,
        selectedBookmark,
        setSelectedBookmark,
        setBookmarkMenuPid,
        setHoles,
        updateHole,
        mapOpenHoles,
        setRefreshKey,
        setToast,
    });

    const setQueryInput = useCallback((value: string) => {
        if (searchRef.current) searchRef.current.value = value;
    }, []);

    useEffect(() => {
        writePreference('search-history', JSON.stringify(recentSearches));
    }, [recentSearches]);

    const refreshPostingIdentities = useCallback(async () => {
        setIdentitiesLoading(true);
        setIdentitiesError('');
        try {
            setPostingIdentities(await fetchPostingIdentities());
        } catch (error) {
            setIdentitiesError(error instanceof Error ? error.message : '读取昵称失败');
        } finally {
            setIdentitiesLoading(false);
        }
    }, []);

    useEffect(() => {
        Promise.allSettled([fetchTags(), fetchBookmarks()]).then(([tagsResult, bookmarksResult]) => {
            if (tagsResult.status === 'fulfilled') setTags(tagsResult.value);
            if (bookmarksResult.status === 'fulfilled') setBookmarkGroups(bookmarksResult.value);
        });
        void refreshPostingIdentities();
    }, [refreshPostingIdentities, setBookmarkGroups]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== '/' && event.key !== 'Escape') return;
            if (document.querySelector('dialog:modal')) return;
            if (
                event.key === '/' &&
                event.target instanceof Element &&
                !event.target.closest('input, textarea, select')
            ) {
                event.preventDefault();
                searchRef.current?.focus();
            }
            if (event.key === 'Escape') {
                setBookmarkMenuPid(null);
                setMobileMenuOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const switchMode = useCallback(
        (nextMode: FeedMode, bookmarkId?: number) => {
            if (nextMode !== mode) setLoading(true);
            setMode(nextMode);
            setSelectedBookmark(bookmarkId);
            setSelectedLabel(undefined);
            setQueryInput('');
            setActiveQuery(parseQuery(''));
            resetDiscussions();
            setCopyMenuPid(null);
            setMobileMenuOpen(false);
            resetFeedScroll();
        },
        [mode, resetDiscussions, resetFeedScroll, setLoading, setQueryInput],
    );

    const selectMineIdentity = useCallback(
        (id: number) => {
            if (id === mineIdentity?.id || !postingIdentities.some((identity) => identity.id === id)) return;
            setLoading(true);
            setMineIdentityId(id);
        },
        [mineIdentity?.id, postingIdentities, setLoading],
    );

    const goHome = useCallback(() => {
        switchMode('latest');
        setRefreshKey((key) => key + 1);
    }, [setRefreshKey, switchMode]);

    const activateSearch = useCallback(
        (source: string) => {
            const normalizedSource = source.trim();
            if (mode === 'mine' && normalizedSource) setMode('latest');
            setActiveQuery(parseQuery(normalizedSource));
            resetDiscussions();
            setCopyMenuPid(null);
            setSelectedBookmark(undefined);
            if (normalizedSource) {
                setRecentSearches((current) =>
                    [normalizedSource, ...current.filter((item) => item !== normalizedSource)].slice(
                        0,
                        SEARCH_HISTORY_LIMIT,
                    ),
                );
            }
            resetFeedScroll();
        },
        [mode, resetDiscussions, resetFeedScroll],
    );

    const submitSearch = useCallback(
        (event: FormEvent) => {
            event.preventDefault();
            activateSearch(searchRef.current?.value ?? '');
        },
        [activateSearch],
    );

    const selectRecentSearch = useCallback(
        (source: string) => {
            setQueryInput(source);
            activateSearch(source);
        },
        [activateSearch, setQueryInput],
    );

    const removeRecentSearch = useCallback(
        (source: string) => setRecentSearches((current) => current.filter((item) => item !== source)),
        [],
    );

    const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

    const clearSearch = useCallback(() => {
        setQueryInput('');
        setActiveQuery(parseQuery(''));
        searchRef.current?.focus();
    }, [setQueryInput]);

    const togglePraiseFor = useCallback(
        async (hole: Hole) => {
            if (likingPidsRef.current.has(hole.pid)) return;
            const wasPraised = hole.is_praise === 1;
            const currentCount = hole.praise_num_show ?? hole.praise_num ?? 0;
            const nextCount = Math.max(0, currentCount + (wasPraised ? -1 : 1));
            likingPidsRef.current.add(hole.pid);
            setLikingPids(new Set(likingPidsRef.current));
            updateHole(hole.pid, (current) => ({
                ...current,
                is_praise: wasPraised ? 0 : 1,
                praise_num: nextCount,
                praise_num_show: nextCount,
            }));
            try {
                await toggleHolePraise(hole.pid);
            } catch (nextError) {
                updateHole(hole.pid, (current) => ({
                    ...current,
                    is_praise: hole.is_praise,
                    praise_num: hole.praise_num,
                    praise_num_show: hole.praise_num_show,
                }));
                setToast(nextError instanceof Error ? nextError.message : '点赞操作失败');
            } finally {
                likingPidsRef.current.delete(hole.pid);
                setLikingPids(new Set(likingPidsRef.current));
            }
        },
        [setToast, updateHole],
    );

    const handlePublished = useCallback((hole: Hole) => {
        setMode('latest');
        setSelectedBookmark(undefined);
        setSelectedLabel(undefined);
        setQueryInput('');
        setActiveQuery(parseQuery(''));
        setHoles((current) => [hole, ...current.filter((item) => item.pid !== hole.pid)]);
    }, []);

    const isSearching = Boolean(activeQuery.source || selectedLabel);

    return {
        mode,
        themeMode,
        commentViewMode,
        mobileMenuOpen,
        setMobileMenuOpen,
        recentSearches,
        activeQuery,
        selectedLabel,
        setSelectedLabel,
        selectedBookmark,
        tags,
        bookmarkGroups,
        blocking,
        postingIdentities,
        identitiesLoading,
        identitiesError,
        refreshPostingIdentities,
        mineIdentity,
        selectMineIdentity,
        holes,
        page,
        hasMore,
        loading,
        feedError,
        setRefreshKey,
        selectedHole,
        setSelectedHole,
        detailStack,
        discussionCache,
        detailLoadingPid,
        expandedCommentPids,
        bookmarkMenuPid,
        setBookmarkMenuPid,
        copyMenuPid,
        setCopyMenuPid,
        bookmarkBusy,
        bookmarkDeleteTarget,
        setBookmarkDeleteTarget,
        blockingWordsOpen,
        setBlockingWordsOpen,
        blockingWordsBusy,
        notificationsOpen,
        setNotificationsOpen,
        unreadNotifications,
        likingPids,
        toast,
        setToast,
        searchRef,
        feedSentinelRef,
        feedViewportRef,
        refreshUnreadCount,
        visibleHoles,
        highlightTerms,
        switchMode,
        goHome,
        submitSearch,
        selectRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        clearSearch,
        cycleTheme,
        toggleCommentView,
        openComments,
        closeInlineComments,
        closeHoleDetails,
        goBackInHoleDetails,
        openHoleDetails,
        loadFirstPage,
        updateHole,
        toggleBookmarkDirect,
        toggleBookmarkFor,
        createBookmarkFor,
        createEmptyBookmark,
        deleteBookmarkGroup,
        togglePraiseFor,
        copyHole,
        copyPid,
        saveBlockingWords,
        handlePublished,
        isSearching,
        currentDetailHole,
    };
}

export type AppController = ReturnType<typeof useAppController>;
