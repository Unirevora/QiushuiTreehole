import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { isDemo, type ReportTarget } from '../api';
import { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { readBackgroundEffects, type BackgroundEffects } from '../features/settings/BackgroundDialog';
import { useReleaseUpdate } from '../features/settings/useReleaseUpdate';
import { loadCustomBackgroundUrl } from '../lib/backgroundStore';
import { readPreference, writePreference } from '../lib/preferences';
import { normalizeThemeColor, themeColorPalette } from '../lib/themeColor';
import { readTypography, type Typography } from '../lib/typography';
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
        blockingWords,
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
        openHoleDetails,
        openReferencedPid,
        switchMode,
        createEmptyBookmark,
        saveBlockingWords,
        handlePublished,
    } = controller;
    const accountState = useTreeholeAccount();
    const { refresh: refreshAccount } = accountState;
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [background, setBackground] = useState<string | null>(null);
    const backgroundUrlRef = useRef<string | null>(null);
    const bookmarkFallbackFocusRef = useRef<HTMLButtonElement>(null);
    const [backgroundEffects, setBackgroundEffects] = useState<BackgroundEffects>(readBackgroundEffects);
    const [aboutOpen, setAboutOpen] = useState(false);
    const { updateAvailable } = useReleaseUpdate();
    const [scoresOpen, setScoresOpen] = useState(false);
    const [themeColorOpen, setThemeColorOpen] = useState(false);
    const [themeColor, setThemeColor] = useState(() => normalizeThemeColor(readPreference('theme-color')));
    const [typographyOpen, setTypographyOpen] = useState(false);
    const [typography, setTypography] = useState(readTypography);
    const [typographyPreview, setTypographyPreview] = useState<Typography | null>(null);
    const activeTypography = typographyPreview ?? typography;
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
    const [accountMenu, setAccountMenu] = useState<'desktop' | 'mobile' | null>(null);
    const sheetHole = currentDetailHole ?? (commentViewMode === 'modal' ? selectedHole : null);

    const applyBackground = useCallback((nextUrl: string | null) => {
        const previous = backgroundUrlRef.current;
        if (previous && previous !== nextUrl && previous.startsWith('blob:')) {
            URL.revokeObjectURL(previous);
        }
        backgroundUrlRef.current = nextUrl;
        setBackground(nextUrl);
    }, []);

    useEffect(() => {
        let active = true;
        void loadCustomBackgroundUrl().then((url) => {
            if (!active) {
                if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
                return;
            }
            applyBackground(url);
        });
        return () => {
            active = false;
            const current = backgroundUrlRef.current;
            if (current && current.startsWith('blob:')) URL.revokeObjectURL(current);
            backgroundUrlRef.current = null;
        };
    }, [applyBackground]);

    useEffect(() => {
        if (mode === 'bounty') refreshAccount();
    }, [mode, refreshAccount]);

    useLayoutEffect(() => {
        if (!themeColor) return;
        const palette = themeColorPalette(themeColor);
        const style = document.documentElement.style;
        style.setProperty('--custom-light-accent', palette.light);
        style.setProperty('--custom-dark-accent', palette.dark);
        style.setProperty('--custom-primary-action', palette.action);
        style.setProperty('--custom-dark-action', palette.darkAction);
        style.setProperty('--custom-primary-hover', 'color-mix(in srgb, var(--primary-action) 91%, black)');
        style.setProperty('--custom-primary-pressed', 'color-mix(in srgb, var(--primary-action) 80%, black)');
        style.setProperty('--custom-emblem-opacity', '0');
        return () => {
            style.removeProperty('--custom-light-accent');
            style.removeProperty('--custom-dark-accent');
            style.removeProperty('--custom-primary-action');
            style.removeProperty('--custom-dark-action');
            style.removeProperty('--custom-primary-hover');
            style.removeProperty('--custom-primary-pressed');
            style.removeProperty('--custom-emblem-opacity');
        };
    }, [themeColor]);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.bodyFont = activeTypography.font;
        root.style.setProperty('--reading-size', `${activeTypography.size}px`);
        return () => {
            delete root.dataset.bodyFont;
            root.style.removeProperty('--reading-size');
        };
    }, [activeTypography.font, activeTypography.size]);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.style.setProperty('--control-blur', `${backgroundEffects.controlBlur}px`);
        return () => {
            root.style.removeProperty('--control-blur');
        };
    }, [backgroundEffects.controlBlur]);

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
    const openBackground = useCallback(() => {
        setBackgroundOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const closeBackground = useCallback(() => setBackgroundOpen(false), []);
    const openThemeColor = useCallback(() => {
        setThemeColorOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const closeThemeColor = useCallback(() => setThemeColorOpen(false), []);
    const openTypography = useCallback(() => {
        setTypographyOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);
    const closeTypography = useCallback(() => {
        setTypographyPreview(null);
        setTypographyOpen(false);
    }, []);
    const saveTypography = useCallback((next: Typography) => {
        writePreference('typography', JSON.stringify(next));
        setTypography(next);
    }, []);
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

    const changeThemeColor = useCallback((color: string | null) => {
        setThemeColor(color);
        writePreference('theme-color', color ?? '');
    }, []);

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

    const openHoleFromNotification = useCallback(
        (pid: number) => void openHoleDetails(pid),
        [openHoleDetails],
    );

    const openReferenceInSheet = useCallback(
        (pid: number, source: Hole) => void openReferencedPid(pid, source),
        [openReferencedPid],
    );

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
            blockingWordsCount: blockingWords.length,
            hasBackground: Boolean(background),
            themeColor,
            readingSize: typography.size,
            updateAvailable,
            onSwitchBookmarks: switchBookmarks,
            onCreateBookmark: createEmptyBookmark,
            onRequestDeleteBookmark: requestDeleteBookmark,
            onSelectTag: selectTag,
            onOpenBlockingWords: openBlockingWords,
            onOpenBackground: openBackground,
            onOpenThemeColor: openThemeColor,
            onOpenTypography: openTypography,
            onOpenAbout: openAbout,
        }),
        [
            background,
            blockingWords.length,
            bookmarkBusy,
            bookmarkGroups,
            createEmptyBookmark,
            mode,
            openAbout,
            openBackground,
            openBlockingWords,
            openThemeColor,
            openTypography,
            requestDeleteBookmark,
            selectTag,
            selectedBookmark,
            selectedLabel,
            switchBookmarks,
            tags,
            themeColor,
            typography.size,
            updateAvailable,
        ],
    );

    return {
        accountState,
        accountMenu,
        background,
        backgroundEffects,
        setBackgroundEffects,
        applyBackground,
        backgroundOpen,
        aboutOpen,
        scoresOpen,
        themeColor,
        themeColorOpen,
        typography: activeTypography,
        setTypographyPreview,
        typographyOpen,
        closeTypography,
        saveTypography,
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
        changeThemeColor,
        reported,
        refreshFeed,
        publishHole,
        closeDiscussion,
        goBackInDiscussion: goBackInHoleDetails,
        openHoleFromNotification,
        openReferenceInSheet,
        onDesktopAccountMenuOpenChange,
        onMobileAccountMenuOpenChange,
    };
}
