import {
    type CSSProperties,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { isDemo, type ReportTarget } from '../api';
import { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { Composer } from '../features/composer/Composer';
import { usePostActions } from '../features/feed/PostCard';
import { readBackgroundEffects } from '../features/settings/BackgroundDialog';
import { loadCustomBackgroundUrl } from '../lib/backgroundStore';
import { readPreference, writePreference } from '../lib/preferences';
import { normalizeThemeColor, themeColorPalette } from '../lib/themeColor';
import { useMediaQuery } from '../lib/useMediaQuery';
import type { BlockingWordMode, BookmarkGroup, Hole } from '../types';
import { AppOverlays } from './AppOverlays';
import { FeedSection } from './FeedSection';
import { LeftRail } from './LeftRail';
import { MobileNav } from './MobileNav';
import { SideTools, type SideToolsProps } from './SideTools';
import { TopBar } from './TopBar';
import type { AppController } from './useAppController';

export function AppView({ controller }: { controller: AppController }) {
    const {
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
        blockingWords,
        blockingWordMode,
        postingIdentities,
        identitiesLoading,
        identitiesError,
        refreshPostingIdentities,
        mineIdentity,
        selectMineIdentity,
        holes,
        hasMore,
        loading,
        feedError,
        setRefreshKey,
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
        openReferencedPid,
        loadFirstPage,
        updateHole,
        createEmptyBookmark,
        deleteBookmarkGroup,
        saveBlockingWords,
        handlePublished,
        isSearching,
        currentDetailHole,
        selectedHole,
        setSelectedHole,
    } = controller;
    const postActions = usePostActions(controller);
    const compactSideTools = useMediaQuery('(max-width: 1060px)');
    const sheetHole = currentDetailHole ?? (commentViewMode === 'modal' ? selectedHole : null);
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [background, setBackground] = useState<string | null>(null);
    const backgroundUrlRef = useRef<string | null>(null);
    const bookmarkFallbackFocusRef = useRef<HTMLButtonElement>(null);
    const [backgroundEffects, setBackgroundEffects] = useState(readBackgroundEffects);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [scoresOpen, setScoresOpen] = useState(false);
    const [themeColorOpen, setThemeColorOpen] = useState(false);
    const [themeColor, setThemeColor] = useState(() => normalizeThemeColor(readPreference('theme-color')));
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
    const [accountMenu, setAccountMenu] = useState<'desktop' | 'mobile' | null>(null);
    const accountState = useTreeholeAccount();
    const { refresh: refreshAccount } = accountState;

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
    const closeAbout = useCallback(() => setAboutOpen(false), []);
    const closeBackground = useCallback(() => setBackgroundOpen(false), []);
    const closeThemeColor = useCallback(() => setThemeColorOpen(false), []);
    const closeReport = useCallback(() => setReportTarget(null), []);
    const closeNotifications = useCallback(() => setNotificationsOpen(false), [setNotificationsOpen]);
    const openNotifications = useCallback(() => setNotificationsOpen(true), [setNotificationsOpen]);
    const closeBlockingWords = useCallback(() => setBlockingWordsOpen(false), [setBlockingWordsOpen]);
    const closeBookmarkDelete = useCallback(() => setBookmarkDeleteTarget(null), [setBookmarkDeleteTarget]);

    const openBlockingWords = useCallback(() => {
        setBlockingWordsOpen(true);
        setMobileMenuOpen(false);
    }, [setBlockingWordsOpen, setMobileMenuOpen]);

    const openBackground = useCallback(() => {
        setBackgroundOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);

    const openThemeColor = useCallback(() => {
        setThemeColorOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);

    const openAbout = useCallback(() => {
        setAboutOpen(true);
        setMobileMenuOpen(false);
    }, [setMobileMenuOpen]);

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
            onSwitchBookmarks: switchBookmarks,
            onCreateBookmark: createEmptyBookmark,
            onRequestDeleteBookmark: requestDeleteBookmark,
            onSelectTag: selectTag,
            onOpenBlockingWords: openBlockingWords,
            onOpenBackground: openBackground,
            onOpenThemeColor: openThemeColor,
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
            requestDeleteBookmark,
            selectTag,
            selectedBookmark,
            selectedLabel,
            switchBookmarks,
            tags,
            themeColor,
        ],
    );

    return (
        <div
            className={`app-shell${background ? ' has-custom-background' : ''}`}
            style={
                background
                    ? ({
                          '--background-opacity': 1 - backgroundEffects.transparency / 100,
                          '--background-blur': `${backgroundEffects.backgroundBlur}px`,
                      } as CSSProperties)
                    : undefined
            }
            onClick={closeMenus}
        >
            {background && (
                <div className="custom-background" aria-hidden="true">
                    <img src={background} alt="" />
                </div>
            )}
            {mobileMenuOpen && (
                <button
                    type="button"
                    className="mobile-drawer-scrim"
                    aria-label="关闭导航"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}
            <LeftRail
                mode={mode}
                mobileMenuOpen={mobileMenuOpen}
                accountMenuOpen={accountMenu === 'desktop'}
                accountState={accountState}
                postingIdentities={postingIdentities}
                identitiesLoading={identitiesLoading}
                identitiesError={identitiesError}
                compactSideTools={compactSideTools}
                sideTools={sideTools}
                onAccountMenuOpenChange={onDesktopAccountMenuOpenChange}
                onNotice={setToast}
                onOpenScores={openScores}
                onGoHome={goHome}
                onSwitchMode={switchMode}
            />

            <main className="main-column">
                <TopBar
                    mobileMenuOpen={mobileMenuOpen}
                    onToggleMobileMenu={toggleMobileMenu}
                    accountMenuOpen={accountMenu === 'mobile'}
                    onAccountMenuOpenChange={onMobileAccountMenuOpenChange}
                    accountState={accountState}
                    postingIdentities={postingIdentities}
                    identitiesLoading={identitiesLoading}
                    identitiesError={identitiesError}
                    onNotice={setToast}
                    onOpenScores={openScores}
                    searchRef={searchRef}
                    recentSearches={recentSearches}
                    onSubmitSearch={submitSearch}
                    onSelectRecentSearch={selectRecentSearch}
                    onRemoveRecentSearch={removeRecentSearch}
                    onClearRecentSearches={clearRecentSearches}
                    onClearSearch={clearSearch}
                    unreadNotifications={unreadNotifications}
                    onOpenNotifications={openNotifications}
                    commentViewMode={commentViewMode}
                    onToggleCommentView={toggleCommentView}
                    themeMode={themeMode}
                    onCycleTheme={cycleTheme}
                />

                <Composer
                    tags={tags}
                    identities={postingIdentities}
                    onPublished={publishHole}
                    onNotice={setToast}
                />

                <FeedSection
                    mode={mode}
                    mineIdentity={mineIdentity}
                    postingIdentities={postingIdentities}
                    identitiesLoading={identitiesLoading}
                    identitiesError={identitiesError}
                    accountState={accountState}
                    activeQuery={activeQuery}
                    holes={holes}
                    visibleHoles={visibleHoles}
                    hasMore={hasMore}
                    loading={loading}
                    feedError={feedError}
                    isSearching={isSearching}
                    actions={postActions}
                    bookmarkMenuPid={bookmarkMenuPid}
                    copyMenuPid={copyMenuPid}
                    bookmarkGroups={bookmarkGroups}
                    bookmarkBusy={bookmarkBusy}
                    likingPids={likingPids}
                    commentViewMode={commentViewMode}
                    expandedCommentPids={expandedCommentPids}
                    discussionCache={discussionCache}
                    highlightTerms={highlightTerms}
                    blockingWords={blockingWords}
                    blockingWordMode={blockingWordMode}
                    feedSentinelRef={feedSentinelRef}
                    onRefresh={refreshFeed}
                    onSelectMineIdentity={selectMineIdentity}
                    onRetry={loadFirstPage}
                    onOpenComments={openComments}
                    onCloseInlineComments={closeInlineComments}
                    onUpdateHole={updateHole}
                    onNotice={setToast}
                    onReport={setReportTarget}
                />
            </main>

            {!compactSideTools && (
                <aside className="right-rail" aria-label="收藏夹、标签与偏好">
                    <div className="right-rail-content">
                        <SideTools {...sideTools} tagMenuPlacement="left" />
                    </div>
                </aside>
            )}

            <MobileNav mode={mode} onSwitchMode={switchMode} />

            <AppOverlays
                sheetHole={sheetHole}
                canGoBack={detailStack.length > 1}
                loadingReference={detailLoadingPid ?? undefined}
                actions={postActions}
                bookmarkMenuPid={bookmarkMenuPid}
                copyMenuPid={copyMenuPid}
                bookmarkGroups={bookmarkGroups}
                bookmarkBusy={bookmarkBusy}
                likingPids={likingPids}
                blockingWords={blockingWords}
                blockingWordMode={blockingWordMode}
                postingIdentities={postingIdentities}
                discussionCache={discussionCache}
                onCloseDiscussion={closeDiscussion}
                onBackInDiscussion={goBackInHoleDetails}
                onUpdateHole={updateHole}
                onOpenReferencedPid={openReferenceInSheet}
                onNotice={setToast}
                onReport={setReportTarget}
                notificationsOpen={notificationsOpen}
                onCloseNotifications={closeNotifications}
                onOpenHole={openHoleFromNotification}
                onReadChanged={refreshUnreadCount}
                blockingWordsOpen={blockingWordsOpen}
                blockingWordsBusy={blockingWordsBusy}
                onCloseBlockingWords={closeBlockingWords}
                onSaveBlockingWords={saveBlockingWordsAction}
                backgroundOpen={backgroundOpen}
                background={background}
                backgroundEffects={backgroundEffects}
                onCloseBackground={closeBackground}
                onBackgroundChange={applyBackground}
                onBackgroundEffectsChange={setBackgroundEffects}
                themeColorOpen={themeColorOpen}
                themeColor={themeColor}
                onCloseThemeColor={closeThemeColor}
                onThemeColorChange={changeThemeColor}
                reportTarget={reportTarget}
                onCloseReport={closeReport}
                onReported={reported}
                aboutOpen={aboutOpen}
                onCloseAbout={closeAbout}
                scoresOpen={scoresOpen}
                onCloseScores={closeScores}
                bookmarkDeleteTarget={bookmarkDeleteTarget}
                bookmarkFallbackFocusRef={bookmarkFallbackFocusRef}
                onCloseBookmarkDelete={closeBookmarkDelete}
                onConfirmBookmarkDelete={deleteBookmarkGroup}
                toast={toast}
            />
        </div>
    );
}
