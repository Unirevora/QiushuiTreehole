import type { BlockingFilter } from '../../lib/blockingWords';
import {
    BookmarkRegular,
    Copy2Regular,
    HeartRegular,
    Flag1Regular,
    Message3Regular,
    BookmarkFilled,
    HeartFilled,
    Message3Filled,
} from '../../components/icons';
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react';
import { memo, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReportTarget } from '../../api';
import { BountyBanner } from '../../components/BountyBanner';
import { BlockedContentBanner } from './BlockedContentBanner';
import { postMenuRef } from '../../components/dropdownPlacement';
import { DropdownCaret } from '../../components/DropdownCaret';
import { IdentityBadges, NamedIdentity } from '../../components/IdentityBadges';
import { ExpandableRichText, RichText } from '../../components/RichText';
import { MediaImages, PostImage } from '../../components/MediaImages';
import { hasCommented, subscribeToCommentParticipation } from '../../lib/commentParticipation';
import { displayText } from '../../normalize';
import { THREAD_OWNER, anonymousName, authorColor, formatTime, fullTime } from '../../lib/presentation';
import type { BookmarkGroup, Hole } from '../../types';
import { BookmarkMenu } from '../bookmarks/BookmarkMenu';
import { bookmarkCount } from '../../lib/bookmarks';
import { QuotedHole } from './QuotedHole';
import { ICON_SIZE } from '../../components/iconSizes';

function tagTone(id?: number) {
    return `tag-tone-${Math.abs(id ?? 0) % 5}`;
}

function referencedPidFor(hole: Hole) {
    const explicitPid = Number(hole.children_pid);
    if (Number.isSafeInteger(explicitPid) && explicitPid > 0 && explicitPid !== hole.pid) return explicitPid;
    const mentionPid = Number(String(hole.mention ?? '').split(',')[0]);
    if (Number.isSafeInteger(mentionPid) && mentionPid > 0 && mentionPid !== hole.pid) return mentionPid;
    const match = displayText(hole.text).match(/(?:^|[^\d])#?(\d{5,})(?!\d)/);
    const inferredPid = Number(match?.[1]);
    return Number.isSafeInteger(inferredPid) && inferredPid > 0 && inferredPid !== hole.pid
        ? inferredPid
        : undefined;
}

export const HoleRow = memo(function HoleRow({
    hole,
    album = false,
    showTags = true,
    showNickname = true,
    bookmarkOpen,
    copyOpen,
    bookmarkGroups,
    bookmarkBusy,
    groupBusy,
    praiseBusy,
    onOpenComments,
    openCommentsOnCardClick = true,
    onOpenBookmarkMenu,
    onChangeBookmark,
    onOpenCopyMenu,
    onCopy,
    onTogglePraise,
    onReport,
    onCopyPid,
    onOpenReferencedHole,
    highlightTerms,
    blocking,
    collapsedLines = 8,
    className = '',
}: {
    hole: Hole;
    album?: boolean;
    showTags?: boolean;
    showNickname?: boolean;
    bookmarkOpen: boolean;
    copyOpen: boolean;
    bookmarkGroups: BookmarkGroup[];
    bookmarkBusy: boolean;
    groupBusy: boolean;
    praiseBusy: boolean;
    onOpenComments: () => void;
    openCommentsOnCardClick?: boolean;
    onOpenBookmarkMenu: () => void;
    onChangeBookmark: (destination?: BookmarkGroup | string) => void;
    onOpenCopyMenu: () => void;
    onCopy: (includeComments: boolean) => void;
    onTogglePraise: () => void;
    onReport: (target: ReportTarget) => void;
    onCopyPid: (pid: number) => void;
    onOpenReferencedHole: (pid: number) => void;
    highlightTerms?: readonly string[];
    blocking: BlockingFilter;
    collapsedLines?: number | 'full';
    className?: string;
}) {
    const blockedWord = blocking.match(hole);
    const nickname = displayText(hole.exclusive_id_info?.exclusive_id).trim();
    const anonymous = nickname && anonymousName(hole, nickname, THREAD_OWNER);
    const [showBlockedContent, setShowBlockedContent] = useState(false);
    const subscribe = useCallback(
        (notify: () => void) => subscribeToCommentParticipation(hole.pid, notify),
        [hole.pid],
    );
    const commented = useSyncExternalStore(subscribe, () => hasCommented(hole.pid));
    useEffect(() => setShowBlockedContent(false), [blockedWord, hole.pid]);
    const openCopyMenu = (event: ReactMouseEvent) => {
        event.stopPropagation();
        if (event.altKey) onCopy(true);
        else onOpenCopyMenu();
    };

    const tag = hole.label_info?.tag_name || hole.tag;
    const tone = tagTone(hole.label_info?.id ?? hole.pid);
    const referencedPid = referencedPidFor(hole);
    const praiseCount = hole.praise_num_show ?? hole.praise_num ?? 0;
    const totalBookmarks = bookmarkCount(hole);
    const isBounty = Number(hole.kind) === 1;
    const rewardCost = Number(hole.reward_cost);
    const hasRewardCost = Number.isFinite(rewardCost) && rewardCost > 0;
    const bountyResolved = Number(hole.has_reward_good) === 1;

    if (blocking.hides(hole)) return null;

    return (
        <article
            className={`hole-row ${isBounty ? 'is-bounty' : ''} ${bountyResolved ? 'is-bounty-resolved' : ''}${className ? ` ${className}` : ''}`}
            data-click-opens={openCommentsOnCardClick || undefined}
            onClick={
                openCommentsOnCardClick
                    ? () => {
                          if (window.getSelection()?.isCollapsed !== false) onOpenComments();
                      }
                    : undefined
            }
        >
            <div className="hole-meta">
                <button
                    type="button"
                    className="pid hole-id"
                    onClick={(event) => {
                        event.stopPropagation();
                        onCopyPid(hole.pid);
                    }}
                    title="复制洞号"
                >
                    #{hole.pid}
                </button>
                <span className="meta-dot" />
                <time title={fullTime(hole.timestamp)}>{formatTime(hole.timestamp)}</time>
                {hole.is_top === 1 && <span className="badge badge-strong">置顶</span>}
                {showTags && tag && <span className={`badge tag-badge ${tone}`}>{tag}</span>}
            </div>
            {showNickname && nickname && (
                <div
                    className="hole-author author-name"
                    style={{ '--comment-color': authorColor(anonymous) } as CSSProperties}
                >
                    <NamedIdentity nickname={nickname} anonymous={anonymous} />
                </div>
            )}
            <IdentityBadges item={hole} />
            {isBounty && (
                <BountyBanner
                    title={bountyResolved ? '悬赏已完成' : '悬赏征集中'}
                    detail={hasRewardCost ? `最佳答案奖励 ${rewardCost} 树叶` : '采纳最佳答案后发放奖励'}
                />
            )}
            {blockedWord && !showBlockedContent ? (
                <BlockedContentBanner word={blockedWord} onReveal={() => setShowBlockedContent(true)} />
            ) : (
                <>
                    {collapsedLines === 'full' ? (
                        <div className="hole-text">
                            <RichText
                                text={hole.text}
                                onPid={onOpenReferencedHole}
                                highlightTerms={highlightTerms}
                            />
                        </div>
                    ) : (
                        <ExpandableRichText
                            text={hole.text}
                            onPid={onOpenReferencedHole}
                            highlightTerms={highlightTerms}
                            className="hole-text"
                            collapsedLines={collapsedLines}
                        />
                    )}
                    {hole.type === 'image' &&
                        (hole.media_ids ? (
                            <MediaImages mediaIds={hole.media_ids} variant="post" album={album} />
                        ) : (
                            <PostImage pid={hole.pid} />
                        ))}
                    {referencedPid && (
                        <QuotedHole
                            key={referencedPid}
                            pid={referencedPid}
                            initialHole={
                                hole.children?.pid === referencedPid ? hole.children : hole.mentionInfo
                            }
                            onOpen={onOpenReferencedHole}
                            highlightTerms={highlightTerms}
                            blocking={blocking}
                            onCopyPid={onCopyPid}
                        />
                    )}
                </>
            )}
            <div className="hole-actions">
                <button
                    type="button"
                    className={`comment-action${commented ? ' is-commented' : ''}`}
                    aria-description={commented ? '你已评论' : undefined}
                    onClick={(event) => {
                        event.stopPropagation();
                        onOpenComments();
                    }}
                >
                    {commented ? (
                        <Message3Filled size={ICON_SIZE.action} />
                    ) : (
                        <Message3Regular size={ICON_SIZE.action} />
                    )}
                    <span>{hole.reply > 0 ? `${hole.reply} 条评论` : '评论'}</span>
                </button>
                <div className="bookmark-anchor">
                    <button
                        type="button"
                        className={`bookmark-main ${hole.is_follow ? 'is-active' : ''}`}
                        aria-label={hole.is_follow ? '取消收藏' : '收藏'}
                        aria-description={
                            totalBookmarks === undefined ? undefined : `${totalBookmarks} 人收藏`
                        }
                        aria-pressed={hole.is_follow === 1}
                        disabled={bookmarkBusy}
                        onClick={(event) => {
                            event.stopPropagation();
                            onChangeBookmark();
                        }}
                    >
                        {hole.is_follow ? (
                            <BookmarkFilled size={ICON_SIZE.action} />
                        ) : (
                            <BookmarkRegular size={ICON_SIZE.action} />
                        )}
                        <span>{hole.is_follow ? '已收藏' : '收藏'}</span>
                        {totalBookmarks !== undefined && (
                            <span className="bookmark-count">{totalBookmarks}</span>
                        )}
                    </button>
                    <button
                        type="button"
                        className="bookmark-menu-trigger"
                        aria-label="选择收藏夹"
                        aria-expanded={bookmarkOpen}
                        disabled={bookmarkBusy}
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpenBookmarkMenu();
                        }}
                    >
                        <DropdownCaret />
                    </button>
                    {bookmarkOpen && (
                        <BookmarkMenu
                            hole={hole}
                            groups={bookmarkGroups}
                            busy={bookmarkBusy}
                            groupBusy={groupBusy}
                            onSelect={onChangeBookmark}
                            onCreate={onChangeBookmark}
                        />
                    )}
                </div>
                <button
                    type="button"
                    className={`praise-button ${hole.is_praise ? 'is-active' : ''}`}
                    aria-label={hole.is_praise ? '取消点赞' : '点赞'}
                    aria-pressed={hole.is_praise === 1}
                    disabled={praiseBusy}
                    onClick={(event) => {
                        event.stopPropagation();
                        onTogglePraise();
                    }}
                >
                    {hole.is_praise ? (
                        <HeartFilled size={ICON_SIZE.action} />
                    ) : (
                        <HeartRegular size={ICON_SIZE.action} />
                    )}
                    <span>{praiseCount}</span>
                </button>
                <div className="hole-end-actions">
                    <div className="copy-anchor">
                        <button
                            type="button"
                            className="copy-hole"
                            aria-label="复制"
                            aria-haspopup="menu"
                            aria-expanded={copyOpen}
                            onClick={openCopyMenu}
                            title="选择复制范围；桌面端可按 Alt/Option 点击直接复制正文和评论"
                        >
                            <Copy2Regular size={ICON_SIZE.action} />
                            <span>复制</span>
                        </button>
                        {copyOpen && (
                            <div
                                ref={postMenuRef}
                                className="popover copy-popover dropdown-panel dropdown-options"
                                role="menu"
                                aria-label="选择复制范围"
                                onClick={(event) => event.stopPropagation()}
                            >
                                <button type="button" role="menuitem" onClick={() => onCopy(false)}>
                                    <Copy2Regular size={ICON_SIZE.action} />
                                    <span>
                                        <strong>复制正文</strong>
                                        <small>包含洞号、时间和正文</small>
                                    </span>
                                </button>
                                <button type="button" role="menuitem" onClick={() => onCopy(true)}>
                                    <Message3Regular size={ICON_SIZE.action} />
                                    <span>
                                        <strong>正文和评论</strong>
                                        <small>同时复制这条树洞的评论</small>
                                    </span>
                                </button>
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        className="report-hole"
                        aria-label="举报帖子"
                        aria-haspopup="dialog"
                        onClick={(event) => {
                            event.stopPropagation();
                            onReport({ pid: hole.pid });
                        }}
                    >
                        <Flag1Regular size={ICON_SIZE.action} />
                        <span>举报</span>
                    </button>
                </div>
            </div>
        </article>
    );
});
