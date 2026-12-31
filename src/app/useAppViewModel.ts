import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MobileLayout } from '../lib/useMediaQuery';
import { isDemo, type ReportTarget } from '../api';
import { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { useAppearancePreferences } from '../features/settings/useAppearancePreferences';
import { useBrowsingPreferences } from '../features/settings/useBrowsingPreferences';
import { useReleaseUpdate } from '../features/settings/useReleaseUpdate';
import type { PreferencePage } from '../features/settings/preferencePages';
import type { BookmarkGroup, Hole } from '../types';
import type { SideToolsProps } from './SideTools';
import type { AppController } from './useAppController';

/** Owns the view-level state and handlers, so the layout component only assembles markup. */
export function useAppViewModel(controller: AppController) {
    const {
        mode,
        themeMode,
        cycleTheme,
        commentViewMode,
        blockingStatus,
        setMobileMenuOpen,
        setSelectedLabel,
        bookmarkGroups,
        selectedBookmark,
        bookmarkBusy,
        tags,
        selectedLabel,
        blocking,
        closePostMenus,
        setBookmarkDeleteTarget,
        setNotificationsOpen,
        setToast,
        loadFirstPage,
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
    const bookmarkFallbackFocusRef = useRef<HTMLButtonElement>(null);
    const appearance = useAppearancePreferences();
    const browsing = useBrowsingPreferences(commentViewMode, controller.changeCommentView);
    const { imageLayout } = browsing.preferences;
    const { background, backgroundEffects, snowing, savedThemeColor, savedTypography, setTypographyPreview } =
        appearance;
    const { updateAvailable } = useReleaseUpdate();
    const [scoresOpen, setScoresOpen] = useState(false);
    const [accountMenu, setAccountMenu] = useState<'desktop' | 'mobile' | null>(null);
    const mobile = useContext(MobileLayout);
    const [composing, setComposing] = useState(false);
    const openComposer = useCallback(() => setComposing(true), []);
    const closeComposer = useCallback(() => setComposing(false), []);
    useEffect(() => {
        if (!mobile) {
            setComposing(false);
            setMobileMenuOpen(false);
        }
        setAccountMenu(null);
    }, [mobile, setMobileMenuOpen]);
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
    const sheetHole = currentDetailHole ?? (commentViewMode === 'modal' ? selectedHole : null);

    useEffect(() => {
        if (mode === 'bounty') refreshAccount();
    }, [mode, refreshAccount]);

    const closeMenus = useCallback(() => {
        closePostMenus();
        setMobileMenuOpen(false);
    }, [closePostMenus, setMobileMenuOpen]);

    const toggleMobileMenu = useCallback(() => {
        closePostMenus();
        setMobileMenuOpen((open) => !open);
    }, [closePostMenus, setMobileMenuOpen]);

    const openScores = useCallback(() => setScoresOpen(true), []);
    const closeScores = useCallback(() => setScoresOpen(false), []);
    const [preference, setPreference] = useState<PreferencePage | null>(null);
    const openPreference = useCallback(
        (page: PreferencePage) => {
            setMobileMenuOpen(false);
            setPreference(page);
        },
        [setMobileMenuOpen],
    );
    const { setThemePreview } = appearance;
    const closePreference = useCallback(() => {
        setThemePreview(undefined);
        setTypographyPreview(null);
        setPreference(null);
    }, [setThemePreview, setTypographyPreview]);

    const closeReport = useCallback(() => setReportTarget(null), []);
    const openNotifications = useCallback(() => setNotificationsOpen(true), [setNotificationsOpen]);
    const closeNotifications = useCallback(() => setNotificationsOpen(false), [setNotificationsOpen]);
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

    const reported = useCallback(() => {
        setReportTarget(null);
        setToast(isDemo ? '演示举报已提交' : '举报已提交');
    }, [setToast]);

    const refreshFeed = useCallback(() => {
        if (mode === 'mine' && !mineIdentity) void refreshPostingIdentities();
        else void loadFirstPage();
        if (mode === 'bounty') refreshAccount();
    }, [mineIdentity, mode, refreshAccount, refreshPostingIdentities, loadFirstPage]);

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

    const { hiddenTags, hideImageOnly, hideCompletedBounties, paused } = blocking.local;
    const localRules = hiddenTags.length + Number(hideImageOnly) + Number(hideCompletedBounties);
    const filterSummary = paused
        ? '已暂停'
        : blockingStatus === 'failed'
          ? '同步失败'
          : blockingStatus === 'loading'
            ? '同步中'
            : localRules
              ? `${localRules + blocking.words.length} 条规则`
              : blocking.words.length
                ? `${blocking.words.length} 个屏蔽词`
                : '未设置';
    const backgroundLabel =
        [background ? '自定义' : '', !backgroundEffects.animations ? '无动画' : snowing ? '飘雪' : '']
            .filter(Boolean)
            .join(' · ') || '默认';
    const sideTools = useMemo<Omit<SideToolsProps, 'tagMenuPlacement'>>(
        () => ({
            mode,
            bookmarkGroups,
            selectedBookmark,
            bookmarkBusy,
            tags,
            selectedLabel,
            filterSummary,
            commentViewMode,
            themeMode,
            onCycleTheme: cycleTheme,
            backgroundLabel,
            themeColor: savedThemeColor,
            typography: savedTypography,
            updateAvailable,
            onSwitchBookmarks: switchBookmarks,
            onCreateBookmark: createEmptyBookmark,
            onRequestDeleteBookmark: requestDeleteBookmark,
            onSelectTag: selectTag,
            onOpenPreference: openPreference,
            imageLayout,
        }),
        [
            backgroundLabel,
            filterSummary,
            commentViewMode,
            themeMode,
            cycleTheme,
            bookmarkBusy,
            bookmarkGroups,
            createEmptyBookmark,
            mode,
            imageLayout,
            requestDeleteBookmark,
            selectTag,
            openPreference,
            selectedBookmark,
            selectedLabel,
            switchBookmarks,
            tags,
            savedThemeColor,
            savedTypography,
            updateAvailable,
        ],
    );

    return {
        accountState,
        mobile,
        composing: mobile && composing,
        openComposer,
        closeComposer,
        accountMenu,
        ...appearance,
        browsing,
        scoresOpen,
        reportTarget,
        setReportTarget,
        bookmarkFallbackFocusRef,
        sheetHole,
        sideTools,
        closeMenus,
        toggleMobileMenu,
        openScores,
        closeScores,
        closeReport,
        openNotifications,
        closeNotifications,
        closeBookmarkDelete,
        saveBlockingWords,
        preference,
        openPreference,
        closePreference,
        reported,
        refreshFeed,
        publishHole,
        closeDiscussion,
        goBackInDiscussion: goBackInHoleDetails,
        onDesktopAccountMenuOpenChange,
        onMobileAccountMenuOpenChange,
    };
}
