import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTags, holeCache, toggleHolePraise } from '../api';
import { usePostingIdentities } from '../features/account/usePostingIdentities';
import { usePostClipboard } from '../features/feed/usePostClipboard';
import { readPreference, tryWritePreference } from '../lib/preferences';
import { parseQuery, type ParsedQuery } from '../search';
import type { FeedMode, Hole, TagNode } from '../types';
import { useBlockingWords } from './useBlockingWords';
import { useBookmarks } from './useBookmarks';
import { useDiscussionNavigation } from './useDiscussionNavigation';
import { useFeed } from './useFeed';
import { usePendingPosts } from './usePendingPosts';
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
    const identities = usePostingIdentities();
    const feedIdentityId = mode === 'mine' ? identities.mineIdentity?.id : undefined;
    const [bookmarkMenuPid, setBookmarkMenuPid] = useState<number | null>(null);
    const [copyMenuPid, setCopyMenuPid] = useState<number | null>(null);
    const closePostMenus = useCallback(() => {
        setBookmarkMenuPid(null);
        setCopyMenuPid(null);
    }, []);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const { isPending: isLiking, begin: beginLike } = usePendingPosts();
    const searchRef = useRef<HTMLInputElement>(null);
    const feedViewportRef = useRef<HTMLDivElement>(null);
    const resetFeedScroll = useCallback(() => {
        feedViewportRef.current?.scrollTo({ top: 0 });
    }, []);

    const { toast, setToast } = useToast();
    const theme = useTheme(setToast);
    const clipboard = usePostClipboard(setToast);
    const unread = useUnreadNotifications();
    const filters = useBlockingWords(setToast);

    const { setHoles, prependPublished, ...feed } = useFeed({
        mode,
        selectedBookmark,
        selectedLabel,
        feedIdentityId,
        activeQuery,
        blocking: filters.blocking,
        onReset: closePostMenus,
        feedViewportRef,
    });

    const { resetDiscussions, mapOpenHoles, ...discussion } = useDiscussionNavigation({
        holes: feed.holes,
        blocking: filters.blocking,
        setToast,
    });

    const updateHole = useCallback(
        (pid: number, updater: (hole: Hole) => Hole) => {
            const update = (hole: Hole) => (hole.pid === pid ? updater(hole) : hole);
            holeCache.update(pid, updater);
            setHoles((current) => {
                const index = current.findIndex((item) => item.pid === pid);
                if (index < 0) return current;
                const next = current.slice();
                next[index] = updater(current[index]);
                return next;
            });
            mapOpenHoles(update);
        },
        [mapOpenHoles, setHoles],
    );

    const bookmarks = useBookmarks({
        mode,
        selectedBookmark,
        setSelectedBookmark,
        setBookmarkMenuPid,
        setHoles,
        updateHole,
        mapOpenHoles,
        setToast,
    });

    const setQueryInput = useCallback((value: string) => {
        if (searchRef.current) searchRef.current.value = value;
    }, []);

    useEffect(() => {
        tryWritePreference('search-history', JSON.stringify(recentSearches));
    }, [recentSearches]);

    useEffect(() => {
        const controller = new AbortController();
        void fetchTags(controller.signal)
            .then((next) => {
                if (!controller.signal.aborted) setTags(next);
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented) return;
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
                if (document.querySelector('.hole-actions .popover')) {
                    event.preventDefault();
                    document
                        .querySelector<HTMLButtonElement>('.hole-actions button[aria-expanded=true]')
                        ?.focus({ preventScroll: true });
                }
                closePostMenus();
                setMobileMenuOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [closePostMenus]);

    const switchMode = useCallback(
        (nextMode: FeedMode, bookmarkId?: number) => {
            setMode(nextMode);
            setSelectedBookmark(bookmarkId);
            setSelectedLabel(undefined);
            setQueryInput('');
            setActiveQuery(parseQuery(''));
            resetDiscussions();
            setMobileMenuOpen(false);
            resetFeedScroll();
        },
        [resetDiscussions, resetFeedScroll, setQueryInput],
    );

    const goHome = useCallback(() => switchMode('latest'), [switchMode]);

    const activateSearch = useCallback(
        (source: string) => {
            const normalizedSource = source.trim();
            if (mode === 'mine' && normalizedSource) setMode('latest');
            setActiveQuery(parseQuery(normalizedSource));
            resetDiscussions();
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
            const finish = beginLike(hole.pid);
            if (!finish) return;
            const wasPraised = hole.is_praise === 1;
            const currentCount = hole.praise_num_show ?? hole.praise_num ?? 0;
            const nextCount = Math.max(0, currentCount + (wasPraised ? -1 : 1));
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
                finish();
            }
        },
        [beginLike, setToast, updateHole],
    );

    const handlePublished = useCallback(
        (hole: Hole) => {
            setMode('latest');
            setSelectedBookmark(undefined);
            setSelectedLabel(undefined);
            setQueryInput('');
            setActiveQuery((current) => (current.source ? parseQuery('') : current));
            prependPublished(hole);
            resetFeedScroll();
        },
        [prependPublished, resetFeedScroll, setQueryInput],
    );

    const isSearching = Boolean(activeQuery.source || selectedLabel);

    return {
        ...theme,
        ...identities,
        ...filters,
        ...feed,
        ...discussion,
        ...bookmarks,
        ...clipboard,
        ...unread,
        mode,
        switchMode,
        goHome,
        selectedLabel,
        setSelectedLabel,
        selectedBookmark,
        tags,
        mobileMenuOpen,
        setMobileMenuOpen,
        notificationsOpen,
        setNotificationsOpen,
        bookmarkMenuPid,
        setBookmarkMenuPid,
        copyMenuPid,
        setCopyMenuPid,
        closePostMenus,
        isLiking,
        togglePraiseFor,
        updateHole,
        handlePublished,
        feedViewportRef,
        searchRef,
        activeQuery,
        recentSearches,
        isSearching,
        submitSearch,
        selectRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        clearSearch,
        toast,
        setToast,
    };
}

export type AppController = ReturnType<typeof useAppController>;
