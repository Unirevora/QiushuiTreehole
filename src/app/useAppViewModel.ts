import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isDemo, type ReportTarget } from '../api';
import { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { useAppearancePreferences } from '../features/settings/useAppearancePreferences';
import { useBrowsingPreferences } from '../features/settings/useBrowsingPreferences';
import { useReleaseUpdate } from '../features/settings/useReleaseUpdate';
import type { BlockingWordMode, BookmarkGroup, Hole } from '../types';
import type { SideToolsProps } from './SideTools';
import type { AppController } from './useAppController';

/** Owns the view-level state and handlers, so the layout component only assembles markup. */
export function useAppViewModel(controller: AppController) {
    const {
        mode,
        commentViewMode,
        setMobileMenuOpen,
        setSelectedLabel,
        bookmarkGroups,
        selectedBookmark,
        bookmarkBusy,
        tags,
        selectedLabel,
        blocking,
        setBookmarkMenuPid,
        setCopyMenuPid,
        setBookmarkDeleteTarget,
        setBlockingWordsOpen,
        setNotificationsOpen,
        setToast,
        setRefreshKey,
        mineIdentity,
        refreshPostingIdentities,
        currentDetailHole,
        selectedHole,
        setSelectedHole,
        closeHoleDetails,
        goBackInHoleDetails,
        switchMode,
        createEmptyBookmark,
        saveBlockingWords,
        handlePublished,
    } = controller;
    const accountState = useTreeholeAccount();
    const { refresh: refreshAccount } = accountState;
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const bookmarkFallbackFocusRef = useRef<HTMLButtonElement>(null);
    const appearance = useAppearancePreferences();
    const browsing = useBrowsingPreferences(commentViewMode, controller.toggleCommentView);
    const {
        show: showBrowsing,
        preferences: { imageLayout },
    } = browsing;
    const { background, backgroundEffects, snowing, themeColor, savedReadingSize, setTypographyPreview } =
        appearance;
    const [aboutOpen, setAboutOpen] = useState(false);
    const { updateAvailable } = useReleaseUpdate();
    const [scoresOpen, setScoresOpen] = useState(false);
    const [themeColorOpen, setThemeColorOpen] = useState(false);
    const [typographyOpen, setTypographyOpen] = useState(false);
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
    const [accountMenu, setAccountMenu] = useState<'desktop' | 'mobile' | null>(null);
    const sheetHole = currentDetailHole ?? (commentViewMode === 'modal' ? selectedHole : null);

    useEffect(() => {
        if (mode === 'bounty') refreshAccount();
    }, [mode, refreshAccount]);

    const closeMenus = useCallback(() => {
        setBookmarkMenuPid(null);
        setCopyMenuPid(null);
        setMobileMenuOpen(false);
    }, [setBookmarkMenuPid, setCopyMenuPid, setMobileMenuOpen]);

    const toggleMobileMenu = useCallback(() => setMobileMenuOpen((open) => !open), [setMobileMenuOpen]);

    const openScores = useCallback(() => setScoresOpen(true), []);
    const closeScores = useCallback(() => setScoresOpen(false), []);
    const openAbout = useCallback(() => {
        setAboutOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const closeAbout = useCallback(() => setAboutOpen(false), []);
    const openBrowsing = useCallback(() => {
        setMobileMenuOpen(false);
        showBrowsing();
    }, [setMobileMenuOpen, showBrowsing]);
    const openBackground = useCallback(() => {
        setBackgroundOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const closeBackground = useCallback(() => setBackgroundOpen(false), []);
    const openThemeColor = useCallback(() => {
        setThemeColorOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const { setThemePreview } = appearance;
    const closeThemeColor = useCallback(() => {
        setThemePreview(undefined);
        setThemeColorOpen(false);
    }, [setThemePreview]);
    const openTypography = useCallback(() => {
        setTypographyOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const closeTypography = useCallback(() => {
        setTypographyPreview(null);
        setTypographyOpen(false);
    }, [setTypographyPreview]);
    const closeReport = useCallback(() => setReportTarget(null), []);
    const openNotifications = useCallback(() => setNotificationsOpen(true), [setNotificationsOpen]);
    const closeNotifications = useCallback(() => setNotificationsOpen(false), [setNotificationsOpen]);
    const openBlockingWords = useCallback(() => {
        setBlockingWordsOpen(true);
        setMobileMenuOpen(false);
    }, [setBlockingWordsOpen, setMobileMenuOpen]);
    const closeBlockingWords = useCallback(() => setBlockingWordsOpen(false), [setBlockingWordsOpen]);
    const closeBookmarkDelete = useCallback(() => setBookmarkDeleteTarget(null), [setBookmarkDeleteTarget]);

    const selectTag = useCallback(
        (value?: number) => {
            if (mode === 'mine') switchMode('latest');
            setSelectedLabel(value);
            setMobileMenuOpen(false);
        },
        [mode, setMobileMenuOpen, setSelectedLabel, switchMode],
    );

    const switchBookmarks = useCallback((id?: number) => switchMode('bookmarks', id), [switchMode]);

    const requestDeleteBookmark = useCallback(
        (group: BookmarkGroup, fallbackFocus: HTMLButtonElement | null) => {
            bookmarkFallbackFocusRef.current = fallbackFocus;
            setBookmarkDeleteTarget(group);
        },
        [setBookmarkDeleteTarget],
    );

    const saveBlockingWordsAction = useCallback(
        (words: string[], nextMode: BlockingWordMode) => void saveBlockingWords(words, nextMode),
        [saveBlockingWords],
    );

    const reported = useCallback(() => {
        setReportTarget(null);
        setToast(isDemo ? '演示举报已提交' : '举报已提交');
    }, [setToast]);

    const refreshFeed = useCallback(() => {
        if (mode === 'mine' && !mineIdentity) void refreshPostingIdentities();
        else setRefreshKey((key) => key + 1);
        if (mode === 'bounty') refreshAccount();
    }, [mineIdentity, mode, refreshAccount, refreshPostingIdentities, setRefreshKey]);

    const publishHole = useCallback(
        (hole: Hole) => {
            handlePublished(hole);
            if (Number(hole.kind) === 1) refreshAccount();
        },
        [handlePublished, refreshAccount],
    );

    const closeDiscussion = useCallback(() => {
        if (currentDetailHole) closeHoleDetails();
        else setSelectedHole(null);
    }, [closeHoleDetails, currentDetailHole, setSelectedHole]);

    const onDesktopAccountMenuOpenChange = useCallback(
        (open: boolean) => setAccountMenu(open ? 'desktop' : null),
        [],
    );

    const onMobileAccountMenuOpenChange = useCallback(
        (open: boolean) => {
            setAccountMenu(open ? 'mobile' : null);
            if (open) setMobileMenuOpen(false);
        },
        [setMobileMenuOpen],
    );

    const sideTools = useMemo<Omit<SideToolsProps, 'tagMenuPlacement'>>(
        () => ({
            mode,
            bookmarkGroups,
            selectedBookmark,
            bookmarkBusy,
            tags,
            selectedLabel,
            blockingWordsCount: blocking.words.length,
            backgroundLabel: !backgroundEffects.animations
                ? '无动画'
                : snowing
                  ? '下雪'
                  : background
                    ? '已设置'
                    : '默认',
            themeColor,
            readingSize: savedReadingSize,
            updateAvailable,
            onSwitchBookmarks: switchBookmarks,
            onCreateBookmark: createEmptyBookmark,
            onRequestDeleteBookmark: requestDeleteBookmark,
            onSelectTag: selectTag,
            onOpenBlockingWords: openBlockingWords,
            onOpenBrowsing: openBrowsing,
            imageLayout,
            onOpenBackground: openBackground,
            onOpenThemeColor: openThemeColor,
            onOpenTypography: openTypography,
            onOpenAbout: openAbout,
        }),
        [
            background,
            backgroundEffects.animations,
            snowing,
            blocking.words.length,
            bookmarkBusy,
            bookmarkGroups,
            createEmptyBookmark,
            mode,
            openAbout,
            openBackground,
            openBlockingWords,
            openBrowsing,
            imageLayout,
            openThemeColor,
            openTypography,
            requestDeleteBookmark,
            selectTag,
            selectedBookmark,
            selectedLabel,
            switchBookmarks,
            tags,
            themeColor,
            savedReadingSize,
            updateAvailable,
        ],
    );

    return {
        accountState,
        accountMenu,
        ...appearance,
        browsing,
        backgroundOpen,
        aboutOpen,
        scoresOpen,
        themeColorOpen,
        typographyOpen,
        closeTypography,
        reportTarget,
        setReportTarget,
        bookmarkFallbackFocusRef,
        sheetHole,
        sideTools,
        closeMenus,
        toggleMobileMenu,
        openScores,
        closeScores,
        openAbout,
        closeAbout,
        openBackground,
        closeBackground,
        openThemeColor,
        closeThemeColor,
        closeReport,
        openNotifications,
        closeNotifications,
        openBlockingWords,
        closeBlockingWords,
        closeBookmarkDelete,
        saveBlockingWords: saveBlockingWordsAction,
        reported,
        refreshFeed,
        publishHole,
        closeDiscussion,
        goBackInDiscussion: goBackInHoleDetails,
        onDesktopAccountMenuOpenChange,
        onMobileAccountMenuOpenChange,
    };
}
