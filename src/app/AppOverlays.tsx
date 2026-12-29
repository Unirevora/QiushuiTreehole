import type { BlockingFilter } from '../lib/blockingWords';
import { scrollBehavior } from '../lib/motion';
import { CheckRegular } from '../components/icons';
import { PreferenceNavigation, type PreferencePage } from '../features/settings/preferencePages';
import { memo, useRef, type RefObject } from 'react';
import type { ReportTarget } from '../api';
import { TextWithHoleIds } from '../components/HoleId';
import { Notice } from '../components/Notice';
import { BookmarkDeleteDialog } from '../features/bookmarks/BookmarkDialogs';
import { CommentsPanel } from '../features/comments/CommentsPanel';
import { DiscussionSheet } from '../features/comments/DiscussionSheet';
import { PostCard } from '../features/feed/PostCard';
import type { PostActions } from '../features/feed/postActions';
import { NotificationCenter } from '../features/notifications/NotificationCenter';
import { AboutDialog } from '../features/settings/AboutDialog';
import type { BackgroundEffects } from '../lib/backgroundEffects';
import { BackgroundDialog } from '../features/settings/BackgroundDialog';
import { BrowsingDialog } from '../features/settings/BrowsingDialog';
import type { useBrowsingPreferences } from '../features/settings/useBrowsingPreferences';
import { BlockingWordsDialog } from '../features/settings/BlockingWordsDialog';
import { ReportDialog } from '../features/settings/ReportDialog';
import { ScoresDialog } from '../features/scores/ScoresDialog';
import { ThemeColorDialog } from '../features/settings/ThemeColorDialog';
import { TypographyDialog } from '../features/settings/TypographyDialog';
import type { Typography } from '../lib/typography';
import type { DiscussionCache } from '../lib/discussionCache';
import type { BookmarkGroup, Hole, PostingIdentity, TagNode } from '../types';
import type { ThemeColors } from '../lib/themeColor';
import type { useBlockingWords, BlockingStatus } from './useBlockingWords';
import { AuthExpiredPrompt } from './AuthExpiredPrompt';
import type { ThemePicker } from './useTheme';
import { ICON_SIZE } from '../components/iconSizes';

interface AppOverlaysProps {
    browsing: ReturnType<typeof useBrowsingPreferences>;
    sheetHole: Hole | null;
    canGoBack: boolean;
    loadingReference?: number;
    actions: PostActions;
    bookmarkMenuPid: number | null;
    copyMenuPid: number | null;
    bookmarkGroups: BookmarkGroup[];
    isBookmarking: (pid?: number) => boolean;
    isLiking: (pid: number) => boolean;
    blocking: BlockingFilter;
    postingIdentities: PostingIdentity[];
    discussionCache: DiscussionCache;
    onCloseDiscussion: () => void;
    onBackInDiscussion: () => void;
    onUpdateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    onNotice: (message: string) => void;
    onReport: (target: ReportTarget) => void;
    notificationsOpen: boolean;
    onCloseNotifications: () => void;
    onReadChanged: () => void;
    preference: PreferencePage | null;
    onOpenPreference: (page: PreferencePage) => void;
    onClosePreference: () => void;
    blockingWordsBusy: boolean;
    blockingStatus: BlockingStatus;
    retryBlockingWords: () => void;
    filterHoles: Hole[];
    filterTags: TagNode[];
    onSaveBlockingWords: ReturnType<typeof useBlockingWords>['saveBlockingWords'];
    background: string | null;
    backgroundEffects: BackgroundEffects;
    onBackgroundChange: (url: string | null) => void;
    onBackgroundEffectsChange: (effects: BackgroundEffects) => void;
    themePicker: ThemePicker;
    typography: Typography;
    onSaveTypography: (typography: Typography) => void;
    onPreviewTypography: (typography: Typography) => void;
    themeColor: ThemeColors;
    onThemeColorChange: (color: ThemeColors) => void;
    onThemePreview: (color: ThemeColors) => void;
    reportTarget: ReportTarget | null;
    onCloseReport: () => void;
    onReported: () => void;
    scoresOpen: boolean;
    onCloseScores: () => void;
    bookmarkDeleteTarget: BookmarkGroup | null;
    bookmarkFallbackFocusRef: RefObject<HTMLButtonElement | null>;
    onCloseBookmarkDelete: () => void;
    onConfirmBookmarkDelete: () => Promise<boolean>;
    toast: string;
}

export const AppOverlays = memo(function AppOverlays({
    browsing,
    sheetHole,
    canGoBack,
    loadingReference,
    actions,
    bookmarkMenuPid,
    copyMenuPid,
    bookmarkGroups,
    isBookmarking,
    isLiking,
    blocking,
    postingIdentities,
    discussionCache,
    onCloseDiscussion,
    onBackInDiscussion,
    onUpdateHole,
    onNotice,
    onReport,
    notificationsOpen,
    onCloseNotifications,
    onReadChanged,
    preference,
    onOpenPreference,
    onClosePreference,
    blockingWordsBusy,
    blockingStatus,
    retryBlockingWords,
    filterHoles,
    filterTags,
    onSaveBlockingWords,
    background,
    backgroundEffects,
    onBackgroundChange,
    onBackgroundEffectsChange,
    themePicker,
    typography,
    onSaveTypography,
    onPreviewTypography,
    themeColor,
    onThemeColorChange,
    onThemePreview,
    reportTarget,
    onCloseReport,
    onReported,
    scoresOpen,
    onCloseScores,
    bookmarkDeleteTarget,
    bookmarkFallbackFocusRef,
    onCloseBookmarkDelete,
    onConfirmBookmarkDelete,
    toast,
}: AppOverlaysProps) {
    const previousHeight = useRef<number>(undefined);
    return (
        <>
            {sheetHole && (
                <DiscussionSheet pid={sheetHole.pid} onClose={onCloseDiscussion}>
                    <CommentsPanel
                        thread={browsing.preferences.thread}
                        key={sheetHole.pid}
                        hole={sheetHole}
                        displayMode="modal"
                        identities={postingIdentities}
                        onClose={onCloseDiscussion}
                        cache={discussionCache}
                        onBack={canGoBack ? onBackInDiscussion : undefined}
                        loadingReference={loadingReference}
                        summary={
                            <div className="sheet-hole-summary">
                                <PostCard
                                    showTags={browsing.preferences.showTags}
                                    showNickname={browsing.preferences.thread.showNicknames}
                                    actions={actions}
                                    hole={sheetHole}
                                    bookmarkOpen={bookmarkMenuPid === sheetHole.pid}
                                    copyOpen={copyMenuPid === sheetHole.pid}
                                    bookmarkGroups={bookmarkGroups}
                                    bookmarkBusy={isBookmarking(sheetHole.pid)}
                                    groupBusy={isBookmarking()}
                                    praiseBusy={isLiking(sheetHole.pid)}
                                    openCommentsOnCardClick={false}
                                    onOpenComments={() =>
                                        document
                                            .getElementById(`comments-anchor-${sheetHole.pid}`)
                                            ?.scrollIntoView({
                                                behavior: scrollBehavior(),
                                            })
                                    }
                                    onReport={onReport}
                                    blocking={blocking}
                                    collapsedLines={6}
                                />
                            </div>
                        }
                        onCommentPublished={() =>
                            onUpdateHole(sheetHole.pid, (hole) => ({ ...hole, reply: hole.reply + 1 }))
                        }
                        onBestAnswerSelected={() => {
                            blocking.recordCompletedBounty?.(sheetHole.pid);
                            onUpdateHole(sheetHole.pid, (hole) => ({ ...hole, has_reward_good: 1 }));
                        }}
                        onNotice={onNotice}
                        onReport={onReport}
                        onPid={(pid) => void actions.openHoleDetails(pid, sheetHole)}
                    />
                </DiscussionSheet>
            )}
            <NotificationCenter
                open={notificationsOpen}
                blocking={blocking}
                onClose={onCloseNotifications}
                onOpenHole={actions.openHoleDetails}
                onCopyPid={actions.copyPid}
                onReadChanged={onReadChanged}
            />
            {preference && (
                <PreferenceNavigation.Provider
                    value={{ page: preference, navigate: onOpenPreference, previousHeight }}
                >
                    {preference === 'blocking' && (
                        <BlockingWordsDialog
                            blocking={blocking}
                            holes={filterHoles}
                            tags={filterTags}
                            status={blockingStatus}
                            onRetry={retryBlockingWords}
                            busy={blockingWordsBusy}
                            onClose={onClosePreference}
                            onSave={onSaveBlockingWords}
                        />
                    )}
                    {preference === 'browsing' && <BrowsingDialog {...browsing} close={onClosePreference} />}
                    {preference === 'background' && (
                        <BackgroundDialog
                            background={background}
                            effects={backgroundEffects}
                            onChange={onBackgroundChange}
                            onEffectsChange={onBackgroundEffectsChange}
                            onClose={onClosePreference}
                        />
                    )}
                    {preference === 'typography' && (
                        <TypographyDialog
                            typography={typography}
                            onPreview={onPreviewTypography}
                            onSave={onSaveTypography}
                            onClose={onClosePreference}
                        />
                    )}
                    {preference === 'theme' && (
                        <ThemeColorDialog
                            themePicker={themePicker}
                            color={themeColor}
                            onClose={onClosePreference}
                            onChange={onThemeColorChange}
                            onPreview={onThemePreview}
                        />
                    )}
                    {preference === 'about' && <AboutDialog onClose={onClosePreference} />}
                </PreferenceNavigation.Provider>
            )}
            {reportTarget && (
                <ReportDialog target={reportTarget} onClose={onCloseReport} onReported={onReported} />
            )}
            {scoresOpen && <ScoresDialog onClose={onCloseScores} />}
            <BookmarkDeleteDialog
                target={bookmarkDeleteTarget}
                busy={isBookmarking()}
                onClose={onCloseBookmarkDelete}
                fallbackFocusRef={bookmarkFallbackFocusRef}
                onConfirm={onConfirmBookmarkDelete}
            />
            <div className="notice-stack">
                <AuthExpiredPrompt />
                {toast && (
                    <Notice icon={<CheckRegular size={ICON_SIZE.heading} />}>
                        <TextWithHoleIds text={toast} />
                    </Notice>
                )}
            </div>
        </>
    );
});
