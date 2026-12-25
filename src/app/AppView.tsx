import { backgroundStyle } from '../lib/backgroundEffects';
import { Snowfall } from '../components/Snowfall';
import { usePostActions } from '../features/feed/PostCard';
import { useMediaQuery } from '../lib/useMediaQuery';
import { AppOverlays } from './AppOverlays';
import { BackToTop } from './BackToTop';
import { FeedMasthead } from './FeedMasthead';
import { FeedSection } from './FeedSection';
import { LeftRail } from './LeftRail';
import { MobileNav } from './MobileNav';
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
        bookmarkBusy,
        bookmarkDeleteTarget,
        blockingWordsOpen,
        blockingWordsBusy,
        notificationsOpen,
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
        isSearching,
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
        loadFirstPage,
        updateHole,
        selectMineIdentity,
        deleteBookmarkGroup,
    } = controller;
    const view = useAppViewModel(controller);
    const postActions = usePostActions(controller);
    const compactSideTools = useMediaQuery('(max-width: 1060px)');
    const { accountMenu, accountState, background, backgroundEffects, snowing, sheetHole, sideTools } = view;

    return (
        <div
            className={`app-shell${background ? ' has-custom-background' : ''}`}
            data-snow={snowing || undefined}
            style={background ? backgroundStyle(backgroundEffects) : undefined}
            onClick={view.closeMenus}
        >
            {background && <Wallpaper src={background} />}
            {snowing && !view.backgroundOpen && <Snowfall />}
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
                    commentViewMode={commentViewMode}
                    onToggleCommentView={toggleCommentView}
                    themeMode={themeMode}
                    onCycleTheme={cycleTheme}
                />

                <FeedMasthead
                    mode={mode}
                    identity={mineIdentity}
                    leafBalance={accountState.account?.leafBalance ?? (accountState.loading ? '…' : '—')}
                    leafStatus={accountState.error || undefined}
                    composer={{
                        tags,
                        identities: postingIdentities,
                        onPublished: view.publishHole,
                        onNotice: setToast,
                    }}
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
                    <FeedSection
                        browsing={view.browsing.preferences}
                        mode={mode}
                        mineIdentity={mineIdentity}
                        postingIdentities={postingIdentities}
                        identitiesLoading={identitiesLoading}
                        identitiesError={identitiesError}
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

            <MobileNav mode={mode} onSwitchMode={switchMode} />

            <AppOverlays
                browsing={view.browsing}
                sheetHole={sheetHole}
                canGoBack={detailStack.length > 1}
                loadingReference={detailLoadingPid ?? undefined}
                actions={postActions}
                bookmarkMenuPid={bookmarkMenuPid}
                copyMenuPid={copyMenuPid}
                bookmarkGroups={bookmarkGroups}
                bookmarkBusy={bookmarkBusy}
                likingPids={likingPids}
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
                blockingWordsOpen={blockingWordsOpen}
                blockingWordsBusy={blockingWordsBusy}
                onCloseBlockingWords={view.closeBlockingWords}
                onSaveBlockingWords={view.saveBlockingWords}
                backgroundOpen={view.backgroundOpen}
                background={background}
                backgroundEffects={backgroundEffects}
                onCloseBackground={view.closeBackground}
                onBackgroundChange={view.applyBackground}
                onBackgroundEffectsChange={view.setBackgroundEffects}
                themeColorOpen={view.themeColorOpen}
                typographyOpen={view.typographyOpen}
                typography={view.typography}
                onCloseTypography={view.closeTypography}
                onSaveTypography={view.saveTypography}
                onPreviewTypography={view.setTypographyPreview}
                themeColor={view.themeColor}
                onCloseThemeColor={view.closeThemeColor}
                onThemeColorChange={view.changeThemeColor}
                onThemePreview={view.setThemePreview}
                reportTarget={view.reportTarget}
                onCloseReport={view.closeReport}
                onReported={view.reported}
                aboutOpen={view.aboutOpen}
                onCloseAbout={view.closeAbout}
                scoresOpen={view.scoresOpen}
                onCloseScores={view.closeScores}
                bookmarkDeleteTarget={bookmarkDeleteTarget}
                bookmarkFallbackFocusRef={view.bookmarkFallbackFocusRef}
                onCloseBookmarkDelete={view.closeBookmarkDelete}
                onConfirmBookmarkDelete={deleteBookmarkGroup}
                toast={toast}
            />
        </div>
    );
}
