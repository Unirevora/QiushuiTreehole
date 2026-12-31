import { backgroundStyle } from '../lib/backgroundEffects';
import { Snowfall } from '../components/Snowfall';
import { ManualImageLoading } from '../components/MediaImages';
import { usePostActions } from '../features/feed/PostCard';
import { useMediaQuery } from '../lib/useMediaQuery';
import { AppOverlays } from './AppOverlays';
import { BackToTop } from './BackToTop';
import { FeedMasthead } from './FeedMasthead';
import { FeedSection } from './FeedSection';
import { LeftRail } from './LeftRail';
import { MobileNav } from './MobileNav';
import { PullToRefresh } from './PullToRefresh';
import { SideTools } from './SideTools';
import { TopBar } from './TopBar';
import type { AppController } from './useAppController';
import { useAppViewModel } from './useAppViewModel';

function Wallpaper({ src }: { src: string }) {
    return (
        <div className="custom-background" aria-hidden="true">
            <img src={src} alt="" />
        </div>
    );
}

export function AppView({ controller }: { controller: AppController }) {
    const {
        mode,
        themeMode,
        commentViewMode,
        mobileMenuOpen,
        recentSearches,
        activeQuery,
        tags,
        bookmarkGroups,
        blocking,
        postingIdentities,
        identitiesLoading,
        identitiesError,
        mineIdentity,
        holes,
        hasMore,
        loading,
        feedError,
        detailStack,
        discussionCache,
        detailLoadingPid,
        expandedCommentPids,
        bookmarkMenuPid,
        copyMenuPid,
        isBookmarking,
        bookmarkDeleteTarget,
        blockingWordsBusy,
        notificationsOpen,
        unreadNotifications,
        isLiking,
        toast,
        setToast,
        searchRef,
        feedSentinelRef,
        feedViewportRef,
        refreshUnreadCount,
        visibleHoles,
        highlightTerms,
        isSearching,
        switchMode,
        goHome,
        submitSearch,
        selectRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        clearSearch,
        cycleTheme,
        openComments,
        closeInlineComments,
        loadFirstPage,
        updateHole,
        selectMineIdentity,
        deleteBookmarkGroup,
    } = controller;
    const view = useAppViewModel(controller);
    const postActions = usePostActions(controller);
    const compactSideTools = useMediaQuery('(max-width: 1060px)');
    const feedPending = loading || (mode === 'mine' && !mineIdentity && identitiesLoading);
    const { accountMenu, accountState, background, backgroundEffects, snowing, sheetHole, sideTools } = view;

    return (
        <ManualImageLoading value={view.browsing.preferences.manualImages}>
            <div
                className={`app-shell${background ? ' has-custom-background' : ''}`}
                data-snow={snowing || undefined}
                style={backgroundStyle(backgroundEffects)}
                onClick={view.closeMenus}
            >
                {background && <Wallpaper src={background} />}
                {snowing && view.preference !== 'background' && (
                    <Snowfall density={backgroundEffects.snowDensity} />
                )}
                {mobileMenuOpen && (
                    <button
                        type="button"
                        className="mobile-drawer-scrim"
                        aria-hidden="true"
                        tabIndex={-1}
                        onClick={() => controller.setMobileMenuOpen(false)}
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
                    onAccountMenuOpenChange={view.onDesktopAccountMenuOpenChange}
                    onNotice={setToast}
                    onOpenScores={view.openScores}
                    onGoHome={goHome}
                    onSwitchMode={switchMode}
                />

                <main className="main-column">
                    <TopBar
                        mobileMenuOpen={mobileMenuOpen}
                        onToggleMobileMenu={view.toggleMobileMenu}
                        accountMenuOpen={accountMenu === 'mobile'}
                        onAccountMenuOpenChange={view.onMobileAccountMenuOpenChange}
                        accountState={accountState}
                        postingIdentities={postingIdentities}
                        identitiesLoading={identitiesLoading}
                        identitiesError={identitiesError}
                        onNotice={setToast}
                        onOpenScores={view.openScores}
                        searchRef={searchRef}
                        recentSearches={recentSearches}
                        onSubmitSearch={submitSearch}
                        onSelectRecentSearch={selectRecentSearch}
                        onRemoveRecentSearch={removeRecentSearch}
                        onClearRecentSearches={clearRecentSearches}
                        onClearSearch={clearSearch}
                        unreadNotifications={unreadNotifications}
                        onOpenNotifications={view.openNotifications}
                        themeMode={themeMode}
                        onCycleTheme={cycleTheme}
                    />

                    <FeedMasthead
                        mode={mode}
                        composing={view.composing}
                        onCloseComposer={view.closeComposer}
                        showComposer={view.browsing.preferences.showComposer}
                        identity={mineIdentity}
                        leafBalance={accountState.account?.leafBalance ?? (accountState.loading ? '…' : '—')}
                        leafStatus={accountState.error || undefined}
                        tags={tags}
                        identities={postingIdentities}
                        onPublished={view.publishHole}
                        onNotice={setToast}
                        onRefresh={view.refreshFeed}
                        onSelectIdentity={selectMineIdentity}
                        scrollRef={feedViewportRef}
                    />

                    <div
                        ref={feedViewportRef}
                        className="feed-viewport"
                        tabIndex={0}
                        role="region"
                        aria-label="树洞列表"
                    >
                        <div className="feed-edge" aria-hidden="true">
                            {background && <Wallpaper src={background} />}
                        </div>
                        {view.mobile && (
                            <PullToRefresh
                                scrollRef={feedViewportRef}
                                pending={feedPending}
                                onRefresh={view.refreshFeed}
                            />
                        )}
                        <FeedSection
                            browsing={view.browsing.preferences}
                            mode={mode}
                            mineIdentity={mineIdentity}
                            postingIdentities={postingIdentities}
                            identitiesError={identitiesError}
                            activeQuery={activeQuery}
                            holes={holes}
                            visibleHoles={visibleHoles}
                            hasMore={hasMore}
                            pending={feedPending}
                            feedError={feedError}
                            isSearching={isSearching}
                            actions={postActions}
                            bookmarkMenuPid={sheetHole ? null : bookmarkMenuPid}
                            copyMenuPid={sheetHole ? null : copyMenuPid}
                            bookmarkGroups={bookmarkGroups}
                            isBookmarking={isBookmarking}
                            isLiking={isLiking}
                            commentViewMode={commentViewMode}
                            expandedCommentPids={expandedCommentPids}
                            discussionCache={discussionCache}
                            highlightTerms={highlightTerms}
                            blocking={blocking}
                            feedSentinelRef={feedSentinelRef}
                            onRetry={loadFirstPage}
                            onOpenComments={openComments}
                            onCloseInlineComments={closeInlineComments}
                            onUpdateHole={updateHole}
                            onNotice={setToast}
                            onReport={view.setReportTarget}
                        />
                    </div>
                    {view.browsing.preferences.showBackToTop && <BackToTop scrollRef={feedViewportRef} />}
                </main>

                {!compactSideTools && (
                    <aside className="right-rail glass-surface" aria-label="收藏夹、标签与偏好">
                        <div className="right-rail-content">
                            <SideTools {...sideTools} tagMenuPlacement="left" />
                        </div>
                    </aside>
                )}

                {view.mobile && (
                    <MobileNav mode={mode} onSwitchMode={switchMode} onCompose={view.openComposer} />
                )}

                <AppOverlays
                    browsing={view.browsing}
                    sheetHole={sheetHole}
                    canGoBack={detailStack.length > 1}
                    loadingReference={detailLoadingPid ?? undefined}
                    actions={postActions}
                    bookmarkMenuPid={bookmarkMenuPid}
                    copyMenuPid={copyMenuPid}
                    bookmarkGroups={bookmarkGroups}
                    isBookmarking={isBookmarking}
                    isLiking={isLiking}
                    blocking={blocking}
                    postingIdentities={postingIdentities}
                    discussionCache={discussionCache}
                    onCloseDiscussion={view.closeDiscussion}
                    onBackInDiscussion={view.goBackInDiscussion}
                    onUpdateHole={updateHole}
                    onNotice={setToast}
                    onReport={view.setReportTarget}
                    notificationsOpen={notificationsOpen}
                    onCloseNotifications={view.closeNotifications}
                    onReadChanged={refreshUnreadCount}
                    preference={view.preference}
                    onOpenPreference={view.openPreference}
                    onClosePreference={view.closePreference}
                    blockingWordsBusy={blockingWordsBusy}
                    blockingStatus={controller.blockingStatus}
                    retryBlockingWords={controller.retryBlockingWords}
                    filterHoles={holes}
                    filterTags={tags}
                    onSaveBlockingWords={view.saveBlockingWords}
                    background={background}
                    backgroundEffects={backgroundEffects}
                    onBackgroundChange={view.applyBackground}
                    onBackgroundEffectsChange={view.setBackgroundEffects}
                    themePicker={controller.themePicker}
                    typography={view.typography}
                    onSaveTypography={view.saveTypography}
                    onPreviewTypography={view.setTypographyPreview}
                    themeColor={view.themeColor}
                    onThemeColorChange={view.changeThemeColor}
                    onThemePreview={view.setThemePreview}
                    reportTarget={view.reportTarget}
                    onCloseReport={view.closeReport}
                    onReported={view.reported}
                    scoresOpen={view.scoresOpen}
                    onCloseScores={view.closeScores}
                    bookmarkDeleteTarget={bookmarkDeleteTarget}
                    bookmarkFallbackFocusRef={view.bookmarkFallbackFocusRef}
                    onCloseBookmarkDelete={view.closeBookmarkDelete}
                    onConfirmBookmarkDelete={deleteBookmarkGroup}
                    toast={toast}
                />
            </div>
        </ManualImageLoading>
    );
}
