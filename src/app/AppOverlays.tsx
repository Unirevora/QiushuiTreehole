import { CheckRegular } from '@mingcute/react/core-regular';
import { memo, type RefObject } from 'react';
import { createPortal } from 'react-dom';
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
import { BackgroundDialog, type BackgroundEffects } from '../features/settings/BackgroundDialog';
import { BlockingWordsDialog } from '../features/settings/BlockingWordsDialog';
import { ReportDialog } from '../features/settings/ReportDialog';
import { ScoresDialog } from '../features/scores/ScoresDialog';
import { ThemeColorDialog } from '../features/settings/ThemeColorDialog';
import { TypographyDialog } from '../features/settings/TypographyDialog';
import type { Typography } from '../lib/typography';
import type { DiscussionCache } from '../lib/discussionCache';
import type { BlockingWordMode, BookmarkGroup, Hole, PostingIdentity } from '../types';
import { AuthExpiredPrompt } from './AuthExpiredPrompt';
import { ICON_SIZE } from '../components/iconSizes';

export interface AppOverlaysProps {
    sheetHole: Hole | null;
    canGoBack: boolean;
    loadingReference?: number;
    actions: PostActions;
    bookmarkMenuPid: number | null;
    copyMenuPid: number | null;
    bookmarkGroups: BookmarkGroup[];
    bookmarkBusy: boolean;
    likingPids: Set<number>;
    blockingWords: string[];
    blockingWordMode: BlockingWordMode;
    postingIdentities: PostingIdentity[];
    discussionCache: DiscussionCache;
    onCloseDiscussion: () => void;
    onBackInDiscussion: () => void;
    onUpdateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    onOpenReferencedPid: (pid: number, source: Hole) => void;
    onNotice: (message: string) => void;
    onReport: (target: ReportTarget) => void;
    notificationsOpen: boolean;
    onCloseNotifications: () => void;
    onOpenHole: (pid: number) => void;
    onReadChanged: () => void;
    blockingWordsOpen: boolean;
    blockingWordsBusy: boolean;
    onCloseBlockingWords: () => void;
    onSaveBlockingWords: (words: string[], mode: BlockingWordMode) => void;
    backgroundOpen: boolean;
    background: string | null;
    backgroundEffects: BackgroundEffects;
    onCloseBackground: () => void;
    onBackgroundChange: (url: string | null) => void;
    onBackgroundEffectsChange: (effects: BackgroundEffects) => void;
    themeColorOpen: boolean;
    typographyOpen: boolean;
    typography: Typography;
    onCloseTypography: () => void;
    onSaveTypography: (typography: Typography) => void;
    onPreviewTypography: (typography: Typography) => void;
    themeColor: string | null;
    onCloseThemeColor: () => void;
    onThemeColorChange: (color: string | null) => void;
    reportTarget: ReportTarget | null;
    onCloseReport: () => void;
    onReported: () => void;
    aboutOpen: boolean;
    onCloseAbout: () => void;
    scoresOpen: boolean;
    onCloseScores: () => void;
    bookmarkDeleteTarget: BookmarkGroup | null;
    bookmarkFallbackFocusRef: RefObject<HTMLButtonElement | null>;
    onCloseBookmarkDelete: () => void;
    onConfirmBookmarkDelete: () => Promise<boolean>;
    toast: string;
}

export const AppOverlays = memo(function AppOverlays({
    sheetHole,
    canGoBack,
    loadingReference,
    actions,
    bookmarkMenuPid,
    copyMenuPid,
    bookmarkGroups,
    bookmarkBusy,
    likingPids,
    blockingWords,
    blockingWordMode,
    postingIdentities,
    discussionCache,
    onCloseDiscussion,
    onBackInDiscussion,
    onUpdateHole,
    onOpenReferencedPid,
    onNotice,
    onReport,
    notificationsOpen,
    onCloseNotifications,
    onOpenHole,
    onReadChanged,
    blockingWordsOpen,
    blockingWordsBusy,
    onCloseBlockingWords,
    onSaveBlockingWords,
    backgroundOpen,
    background,
    backgroundEffects,
    onCloseBackground,
    onBackgroundChange,
    onBackgroundEffectsChange,
    themeColorOpen,
    typographyOpen,
    typography,
    onCloseTypography,
    onSaveTypography,
    onPreviewTypography,
    themeColor,
    onCloseThemeColor,
    onThemeColorChange,
    reportTarget,
    onCloseReport,
    onReported,
    aboutOpen,
    onCloseAbout,
    scoresOpen,
    onCloseScores,
    bookmarkDeleteTarget,
    bookmarkFallbackFocusRef,
    onCloseBookmarkDelete,
    onConfirmBookmarkDelete,
    toast,
}: AppOverlaysProps) {
    return (
        <>
            {sheetHole && (
                <DiscussionSheet pid={sheetHole.pid} onClose={onCloseDiscussion}>
                    <CommentsPanel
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
                                    actions={actions}
                                    hole={sheetHole}
                                    bookmarkOpen={bookmarkMenuPid === sheetHole.pid}
                                    copyOpen={copyMenuPid === sheetHole.pid}
                                    bookmarkGroups={bookmarkGroups}
                                    bookmarkBusy={bookmarkBusy}
                                    praiseBusy={likingPids.has(sheetHole.pid)}
                                    openCommentsOnCardClick={false}
                                    onOpenComments={() =>
                                        document
                                            .getElementById(`comments-anchor-${sheetHole.pid}`)
                                            ?.scrollIntoView({
                                                behavior: window.matchMedia(
                                                    '(prefers-reduced-motion: reduce)',
                                                ).matches
                                                    ? 'instant'
                                                    : 'smooth',
                                            })
                                    }
                                    onReport={onReport}
                                    blockingWords={blockingWords}
                                    blockingWordMode={blockingWordMode}
                                    collapsedLines={6}
                                />
                            </div>
                        }
                        onCommentPublished={() =>
                            onUpdateHole(sheetHole.pid, (hole) => ({ ...hole, reply: hole.reply + 1 }))
                        }
                        onBestAnswerSelected={() =>
                            onUpdateHole(sheetHole.pid, (hole) => ({ ...hole, has_reward_good: 1 }))
                        }
                        onNotice={onNotice}
                        onReport={onReport}
                        onPid={(pid) => onOpenReferencedPid(pid, sheetHole)}
                    />
                </DiscussionSheet>
            )}
            <NotificationCenter
                open={notificationsOpen}
                onClose={onCloseNotifications}
                onOpenHole={onOpenHole}
                onReadChanged={onReadChanged}
            />
            {blockingWordsOpen && (
                <BlockingWordsDialog
                    words={blockingWords}
                    mode={blockingWordMode}
                    busy={blockingWordsBusy}
                    onClose={onCloseBlockingWords}
                    onSave={onSaveBlockingWords}
                />
            )}
            {backgroundOpen && (
                <BackgroundDialog
                    background={background}
                    effects={backgroundEffects}
                    onChange={onBackgroundChange}
                    onEffectsChange={onBackgroundEffectsChange}
                    onClose={onCloseBackground}
                />
            )}
            {typographyOpen && (
                <TypographyDialog
                    typography={typography}
                    onPreview={onPreviewTypography}
                    onSave={onSaveTypography}
                    onClose={onCloseTypography}
                />
            )}
            {themeColorOpen && (
                <ThemeColorDialog
                    color={themeColor}
                    onClose={onCloseThemeColor}
                    onChange={onThemeColorChange}
                />
            )}
            {reportTarget &&
                createPortal(
                    <ReportDialog target={reportTarget} onClose={onCloseReport} onReported={onReported} />,
                    document.body,
                )}
            {aboutOpen && <AboutDialog onClose={onCloseAbout} />}
            {scoresOpen && <ScoresDialog onClose={onCloseScores} />}
            <BookmarkDeleteDialog
                target={bookmarkDeleteTarget}
                busy={bookmarkBusy}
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
