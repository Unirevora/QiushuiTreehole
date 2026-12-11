import { type CSSProperties } from 'react';
import { usePostActions } from '../features/feed/PostCard';
import { useMediaQuery } from '../lib/useMediaQuery';
import { AppOverlays } from './AppOverlays';
import { BackToTop } from './BackToTop';
import { FeedMasthead, feedCompactThreshold } from './FeedMasthead';
import { FeedSection } from './FeedSection';
import { LeftRail } from './LeftRail';
import { MobileNav } from './MobileNav';
import { SideTools } from './SideTools';
import { TopBar } from './TopBar';
import type { AppController } from './useAppController';
import { useAppViewModel } from './useAppViewModel';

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
        blockingWords,
        blockingWordMode,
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
    const { accountMenu, accountState, background, backgroundEffects, sheetHole, sideTools } = view;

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
            onClick={view.closeMenus}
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

            <main
                className="main-column"
                style={{ '--feed-compact-threshold': `${feedCompactThreshold}px` } as CSSProperties}
            >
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
                    <div className="feed-content">
                        <FeedSection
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
                            blockingWords={blockingWords}
                            blockingWordMode={blockingWordMode}
                            feedSentinelRef={feedSentinelRef}
                            onRetry={loadFirstPage}
                            onOpenComments={openComments}
                            onCloseInlineComments={closeInlineComments}
                            onUpdateHole={updateHole}
                            onNotice={setToast}
                            onReport={view.setReportTarget}
                        />
                    </div>
                </div>
                <BackToTop scrollRef={feedViewportRef} />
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
                onCloseDiscussion={view.closeDiscussion}
                onBackInDiscussion={view.goBackInDiscussion}
                onUpdateHole={updateHole}
                onOpenReferencedPid={view.openReferenceInSheet}
                onNotice={setToast}
                onReport={view.setReportTarget}
                notificationsOpen={notificationsOpen}
                onCloseNotifications={view.closeNotifications}
                onOpenHole={view.openHoleFromNotification}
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
