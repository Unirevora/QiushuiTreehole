import { memo } from 'react';
import { AwardRegular, Loading3Regular } from '../../components/icons';
import type { CSSProperties } from 'react';
import type { ReportTarget } from '../../api';
import { commentColorIndex, commentColorToken } from '../../commentColors';
import { BountyBanner } from '../../components/BountyBanner';
import { IdentityBadges, NamedIdentity } from '../../components/IdentityBadges';
import { MediaImages } from '../../components/MediaImages';
import { ExpandableRichText, RichText } from '../../components/RichText';
import { THREAD_OWNER, commentAuthorKey, commentIdentity, fullTime } from '../../lib/presentation';
import type { ThreadPreferences } from '../settings/useBrowsingPreferences';
import { displayText } from '../../normalize';
import type { TreeholeComment } from '../../types';
import { ICON_SIZE } from '../../components/iconSizes';

function commentColor(name = '洞友') {
    const normalizedName = displayText(name) || '洞友';
    return commentColorToken(commentColorIndex(normalizedName));
}

export const CommentRow = memo(function CommentRow({
    comment,
    quoteAuthor = comment.quote?.name_tag,
    thread,
    timeLabel,
    rewardCost,
    canSetBest,
    settingBest,
    filtered,
    replySelected,
    located,
    justPublished,
    locating,
    composerId,
    onAuthorClick,
    onReply,
    onLocateQuote,
    onReport,
    onPid,
    onSetBest,
}: {
    comment: TreeholeComment;
    quoteAuthor?: string;
    thread: ThreadPreferences;
    timeLabel: string;
    rewardCost?: number;
    canSetBest: boolean;
    settingBest: boolean;
    filtered: boolean;
    replySelected: boolean;
    located: boolean;
    justPublished: boolean;
    locating: boolean;
    composerId: string;
    onAuthorClick: (comment: TreeholeComment, color: string) => void;
    onReply: (comment: TreeholeComment) => void;
    onLocateQuote: (comment: TreeholeComment) => void;
    onReport: (target: ReportTarget) => void;
    onPid: (pid: number) => void;
    onSetBest: (comment: TreeholeComment) => void;
}) {
    const { nickname, anonymous, label } = commentIdentity(comment, thread.showNicknames);
    const isThreadOwner = commentAuthorKey(comment) === THREAD_OWNER;
    const highlight = isThreadOwner && thread.highlightOwner;
    const color = highlight
        ? 'var(--comment-name-5)'
        : anonymous === THREAD_OWNER
          ? 'var(--text)'
          : commentColor(anonymous);
    const quoteColor = quoteAuthor ? commentColor(quoteAuthor) : color;
    const isBestAnswer = Number(comment.reward_good) === 1;
    return (
        <article
            className={`comment-row${highlight ? ' is-thread-owner' : ''}${replySelected ? ' is-reply-target' : ''}${located ? ' is-located' : ''}`}
            data-cid={comment.cid}
            tabIndex={-1}
            style={{ '--comment-color': color, '--quote-color': quoteColor } as CSSProperties}
            onClick={() => {
                if (window.getSelection()?.isCollapsed !== false) onReply(comment);
            }}
        >
            {isBestAnswer && (
                <BountyBanner
                    title="最佳答案"
                    detail={rewardCost ? `已获得 ${rewardCost} 树叶` : undefined}
                    bestAnswer
                />
            )}
            <div className="comment-main">
                <div className="comment-heading">
                    <div className="comment-meta">
                        <button
                            type="button"
                            className={`comment-author author-name ${filtered ? 'active' : ''}`}
                            aria-pressed={filtered}
                            title={filtered ? `取消只看 ${label}` : `只看 ${label}`}
                            onClick={(event) => {
                                event.stopPropagation();
                                onAuthorClick(comment, color);
                            }}
                        >
                            {nickname ? (
                                <NamedIdentity nickname={nickname} anonymous={anonymous} />
                            ) : (
                                anonymous
                            )}
                        </button>
                        {isThreadOwner && anonymous !== THREAD_OWNER && (
                            <span className="comment-owner-label">洞主</span>
                        )}
                        <time title={fullTime(comment.timestamp)}>{timeLabel}</time>
                        <IdentityBadges item={comment} />
                        {justPublished && <span className="comment-new-label">刚发布</span>}
                    </div>
                    {canSetBest && (
                        <button
                            type="button"
                            className="set-best-answer"
                            disabled={settingBest}
                            onClick={(event) => {
                                event.stopPropagation();
                                onSetBest(comment);
                            }}
                        >
                            {settingBest ? (
                                <Loading3Regular className="spin" size={ICON_SIZE.compact} />
                            ) : (
                                <AwardRegular size={ICON_SIZE.compact} />
                            )}
                            设为最佳答案
                        </button>
                    )}
                    {thread.showActions && (
                        <div className="comment-actions">
                            <button
                                type="button"
                                className="comment-reply-trigger"
                                aria-label={`回复 ${label}`}
                                aria-pressed={replySelected}
                                aria-controls={composerId}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onReply(comment);
                                }}
                            >
                                回复
                            </button>
                            <button
                                type="button"
                                className="comment-report-trigger"
                                aria-label={`举报 ${label} 的回复`}
                                aria-haspopup="dialog"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onReport({ pid: comment.pid, cid: comment.cid });
                                }}
                            >
                                举报
                            </button>
                        </div>
                    )}
                </div>
                {comment.quote && quoteAuthor && (
                    <blockquote
                        className="comment-quote"
                        aria-busy={locating}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (!locating && window.getSelection()?.isCollapsed !== false)
                                onLocateQuote(comment);
                        }}
                    >
                        <ExpandableRichText
                            text={comment.quote.text}
                            onPid={onPid}
                            className="quote-text"
                            collapsedLines={3}
                            expandLabel="展开引用"
                            prefix={
                                <button
                                    type="button"
                                    className="quote-author"
                                    aria-label={`定位到 ${quoteAuthor} 的原评论`}
                                    disabled={locating}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onLocateQuote(comment);
                                    }}
                                >
                                    {quoteAuthor}
                                </button>
                            }
                        />
                    </blockquote>
                )}
                {comment.text && (
                    <p>
                        <RichText text={comment.text} onPid={onPid} />
                    </p>
                )}
                <MediaImages mediaIds={comment.media_ids} variant="comment" />
            </div>
        </article>
    );
});
