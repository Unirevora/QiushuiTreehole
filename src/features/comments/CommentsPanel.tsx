import { ArrowLeftRegular, CloseRegular, Loading3Regular } from '../../components/icons';
import type { CSSProperties, ReactNode } from 'react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReportTarget } from '../../api';
import { HoleId } from '../../components/HoleId';
import { IconButton } from '../../components/IconButton';
import { InlineError } from '../../components/InlineError';
import { SegmentedControl } from '../../components/SegmentedControl';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { WindowCloseButton } from '../../components/WindowCloseButton';
import type { DiscussionCache } from '../../lib/discussionCache';
import { scrollBehavior } from '../../lib/motion';
import { THREAD_OWNER, commentAuthorKey, commentIdentity, formatTime } from '../../lib/presentation';
import { defaultBrowsing, type ThreadPreferences } from '../settings/useBrowsingPreferences';
import { useSheetHeight } from '../../lib/useSheetHeight';
import type { CommentViewMode, Hole, PostingIdentity, TreeholeComment } from '../../types';
import { EmptyState, LoadingRows } from '../feed/FeedStates';
import { ConfirmationDialog } from '../settings/ConfirmationDialog';
import { CommentComposer } from './CommentComposer';
import { CommentRow } from './CommentRow';
import { useComments } from './useComments';
import { ICON_SIZE } from '../../components/iconSizes';

import { anonymousQuoteAuthors, createQuoteSourceFinder } from './quoteSource';

export function CommentsPanel({
    hole,
    thread = defaultBrowsing.thread,
    displayMode,
    identities,
    onClose,
    summary,
    onBack,
    loadingReference,
    cache,
    onCommentPublished,
    onBestAnswerSelected,
    onNotice,
    onReport,
    onPid,
}: {
    hole: Hole;
    thread?: ThreadPreferences;
    displayMode: CommentViewMode;
    identities: PostingIdentity[];
    onClose: () => void;
    summary?: ReactNode;
    onBack?: () => void;
    loadingReference?: number;
    cache?: DiscussionCache;
    onCommentPublished: () => void;
    onBestAnswerSelected: () => void;
    onNotice: (message: string) => void;
    onReport: (target: ReportTarget) => void;
    onPid: (pid: number) => void;
}) {
    const {
        sort,
        setSort,
        comments,
        loading,
        error,
        loadingMore,
        hasMore,
        loadMore,
        rewardCost,
        canSelectBest,
        settingBestCid,
        handleSetBest,
        addPublishedComment,
    } = useComments({ hole, cache, defaultSort: thread.defaultSort, onBestAnswerSelected, onNotice });
    const [authorFilter, setAuthorFilter] = useState<string | null>(null);
    const [authorChip, setAuthorChip] = useState<{ comment: TreeholeComment; color: string } | null>(null);
    const authorLabel = authorChip
        ? commentIdentity(authorChip.comment, thread.showNicknames).label
        : undefined;
    const [replyTarget, setReplyTarget] = useState<TreeholeComment | null>(null);
    const [bestAnswerTarget, setBestAnswerTarget] = useState<TreeholeComment | null>(null);
    const [located, setLocated] = useState<{ cid: number } | null>(null);
    const [locatingCid, setLocatingCid] = useState<number | null>(null);
    const [publishedCid, setPublishedCid] = useState<number | null>(null);
    const composerId = useId();
    const sortGroup = useId();
    const panelRef = useRef<HTMLElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        setAuthorFilter(null);
        setAuthorChip(null);
        setReplyTarget(null);
        setBestAnswerTarget(null);
        setLocated(null);
        setLocatingCid(null);
        setPublishedCid(null);
    }, [hole.pid]);

    const visibleComments = useMemo(() => {
        if (!authorFilter) return comments;
        return comments.filter((comment) => commentAuthorKey(comment) === authorFilter);
    }, [authorFilter, comments]);
    const quoteAuthor = useMemo(
        () => (thread.showNicknames ? undefined : anonymousQuoteAuthors(comments)),
        [comments, thread.showNicknames],
    );
    const emptyMessage =
        loading || error || visibleComments.length
            ? null
            : !comments.length
              ? { title: '尚待知音', subtitle: 'No comments' }
              : authorFilter === THREAD_OWNER
                ? { title: '未闻洞主', subtitle: 'No replies from the author' }
                : { title: '静候回音', subtitle: `No replies from ${authorLabel ?? authorFilter}` };

    useLayoutEffect(() => {
        if (!located) return;
        const row = scrollRef.current?.querySelector<HTMLElement>(`[data-cid="${located.cid}"]`);
        if (!row) return;
        row.focus({ preventScroll: true });
        row.scrollIntoView?.({
            block: displayMode === 'modal' ? 'start' : 'nearest',
            behavior: scrollBehavior(),
        });
        const timer = window.setTimeout(() => setLocated(null), 2400);
        return () => window.clearTimeout(timer);
    }, [displayMode, located]);

    const measureKey = `${hole.pid}:${error}:${authorFilter ?? ''}:${visibleComments.length}:${replyTarget?.cid ?? ''}`;
    useSheetHeight(panelRef, true, measureKey, loading);

    const handleAuthorClick = useCallback(
        (comment: TreeholeComment, color: string) => {
            const author = commentAuthorKey(comment);
            if (author !== THREAD_OWNER && author !== authorFilter) setAuthorChip({ comment, color });
            setAuthorFilter((current) => (current === author ? null : author));
            setReplyTarget(null);
        },
        [authorFilter],
    );

    const handleReply = useCallback((comment: TreeholeComment) => {
        setReplyTarget((current) => (current?.cid === comment.cid ? null : comment));
    }, []);

    const locateQuote = useCallback(
        async ({ cid, quote }: TreeholeComment) => {
            if (!quote || locatingCid !== null || loadingMore) return;
            const findSource = createQuoteSourceFinder(cid, quote);
            let source = findSource(comments, hasMore);
            if (source === undefined && hasMore) {
                setLocatingCid(cid);
                try {
                    source = await loadMore(findSource);
                    if (source === undefined) return;
                } finally {
                    setLocatingCid(null);
                }
            }
            if (!source) {
                onNotice('未找到这条引用的原评论');
                return;
            }
            const sourceAuthor = commentAuthorKey(source);
            setAuthorFilter((current) => (current === sourceAuthor ? current : null));
            setLocated({ cid: source.cid });
        },
        [comments, hasMore, loadingMore, loadMore, locatingCid, onNotice],
    );

    const handlePublished = (comment: TreeholeComment, replyCid?: number) => {
        addPublishedComment(comment);
        setPublishedCid(comment.cid);
        setReplyTarget((current) => (current?.cid === replyCid ? null : current));
        setAuthorFilter(null);
        onCommentPublished();
    };

    const discussion = (
        <>
            <header className="drawer-header">
                {onBack && (
                    <IconButton label="返回来源树洞" className="discussion-back" onClick={onBack}>
                        <ArrowLeftRegular size={ICON_SIZE.chrome} />
                    </IconButton>
                )}
                <div className="discussion-title">
                    <h2 id={`comments-title-${hole.pid}`}>
                        树洞 <HoleId pid={hole.pid} />
                    </h2>
                    <div className="comment-filter" inert={!authorFilter || authorFilter === THREAD_OWNER}>
                        <button
                            className="comment-filter-clear"
                            type="button"
                            style={{ '--author-filter-color': authorChip?.color } as CSSProperties}
                            onClick={() => setAuthorFilter(null)}
                            aria-label={authorLabel ? `取消只看 ${authorLabel}` : undefined}
                            title={authorLabel}
                        >
                            <span>{authorLabel}</span>
                            <CloseRegular size={ICON_SIZE.compact} />
                        </button>
                    </div>
                    {Number(hole.kind) === 1 && (
                        <span className="bounty-comment-summary">
                            悬赏{rewardCost ? ` ${rewardCost} 树叶` : ''}
                            {Number(hole.has_reward_good) === 1 ? ' · 已采纳' : ''}
                        </span>
                    )}
                </div>
                <div className="comment-header-actions">
                    <ToggleSwitch
                        className="owner-filter"
                        checked={authorFilter === THREAD_OWNER}
                        onChange={(enabled) => {
                            setAuthorFilter(enabled ? THREAD_OWNER : null);
                            setReplyTarget(null);
                        }}
                    >
                        只看洞主
                    </ToggleSwitch>
                    <SegmentedControl role="radiogroup" aria-label="评论排序">
                        {(['asc', 'desc'] as const).map((option) => (
                            <label key={option}>
                                <input
                                    className="visually-hidden"
                                    type="radio"
                                    name={sortGroup}
                                    checked={sort === option}
                                    onChange={() => setSort(option)}
                                />
                                <span className="segmented-option">{option === 'asc' ? '最早' : '最新'}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                </div>
                <WindowCloseButton
                    label="关闭评论"
                    className="drawer-close"
                    ref={closeButtonRef}
                    onClick={onClose}
                />
                {loadingReference && (
                    <div className="reference-loading" role="status">
                        <Loading3Regular className="spin" size={ICON_SIZE.menu} />
                        <span>
                            正在打开 <HoleId pid={loadingReference} />
                        </span>
                    </div>
                )}
            </header>
            <div
                ref={scrollRef}
                id={`comments-list-${hole.pid}`}
                className="comments-scroll"
                role={displayMode === 'modal' ? 'region' : undefined}
                aria-label={displayMode === 'modal' ? '评论列表' : undefined}
                tabIndex={displayMode === 'modal' ? 0 : undefined}
            >
                {summary}
                <div className="comments-anchor" id={`comments-anchor-${hole.pid}`} />
                <EmptyState message={emptyMessage} />
                {loading ? (
                    <LoadingRows count={1} />
                ) : error ? (
                    <InlineError message={error} />
                ) : comments.length ? (
                    <>
                        {visibleComments.map((comment) => (
                            <CommentRow
                                key={comment.cid}
                                comment={comment}
                                quoteAuthor={comment.quote && quoteAuthor?.(comment.quote)}
                                thread={thread}
                                timeLabel={formatTime(comment.timestamp)}
                                rewardCost={rewardCost}
                                canSetBest={canSelectBest && Number(comment.is_lz) === 0}
                                settingBest={settingBestCid === comment.cid}
                                filtered={authorFilter === commentAuthorKey(comment)}
                                replySelected={replyTarget?.cid === comment.cid}
                                located={located?.cid === comment.cid}
                                justPublished={publishedCid === comment.cid}
                                locating={locatingCid === comment.cid}
                                composerId={composerId}
                                onAuthorClick={handleAuthorClick}
                                onReply={handleReply}
                                onLocateQuote={locateQuote}
                                onReport={onReport}
                                onPid={onPid}
                                onSetBest={setBestAnswerTarget}
                            />
                        ))}
                        {hasMore && (
                            <button
                                type="button"
                                className="load-more"
                                onClick={() => void loadMore()}
                                disabled={loadingMore}
                            >
                                {loadingMore && <Loading3Regular className="spin" size={ICON_SIZE.action} />}
                                查看更多评论
                            </button>
                        )}
                    </>
                ) : null}
            </div>
        </>
    );

    const composer = (
        <CommentComposer
            id={composerId}
            pid={hole.pid}
            replyTo={replyTarget ?? undefined}
            showNicknames={thread.showNicknames}
            identities={identities}
            onPublished={handlePublished}
            onClearReply={() => setReplyTarget(null)}
            onNotice={onNotice}
        />
    );

    const bestAnswerDialog = bestAnswerTarget && (
        <ConfirmationDialog
            title="设为最佳答案"
            confirmLabel="确认采纳"
            busyLabel="正在采纳…"
            busy={settingBestCid !== null}
            fallbackFocusRef={closeButtonRef}
            onClose={() => setBestAnswerTarget(null)}
            onConfirm={() => handleSetBest(bestAnswerTarget)}
        >
            确认将 {commentIdentity(bestAnswerTarget, thread.showNicknames).label}{' '}
            的回复设为最佳答案吗？悬赏发放后不可更改。
        </ConfirmationDialog>
    );

    if (displayMode === 'inline') {
        return (
            <>
                <section
                    ref={panelRef}
                    className="comments-inline glass-surface"
                    aria-labelledby={`comments-title-${hole.pid}`}
                >
                    {discussion}
                    {composer}
                </section>
                {bestAnswerDialog}
            </>
        );
    }

    return (
        <>
            <section className="discussion-sheet-content" ref={panelRef}>
                <aside className="comments-drawer">{discussion}</aside>
                {composer}
            </section>
            {bestAnswerDialog}
        </>
    );
}
