import { AwardRegular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { ExpandableRichText } from '../../components/RichText';
import { formatTime, fullTime } from '../../lib/presentation';
import type { Hole } from '../../types';

export function QuoteHeader({
    hole,
    pid,
    onCopyPid,
}: {
    hole?: Partial<Hole>;
    pid: number;
    onCopyPid: (pid: number) => void;
}) {
    const isBounty = Number(hole?.kind) === 1;
    const timestamp = Number(hole?.timestamp);
    const rewardCost = Number(hole?.reward_cost);
    const bountyLabel =
        Number.isFinite(rewardCost) && rewardCost > 0 ? `悬赏 ${rewardCost} 树叶` : '悬赏树洞';
    return (
        <div className="quoted-hole-meta">
            <button
                type="button"
                className="hole-id"
                onClick={(event) => {
                    event.stopPropagation();
                    onCopyPid(pid);
                }}
                title="复制洞号"
            >
                #{pid}
            </button>
            {timestamp > 0 && <time title={fullTime(timestamp)}>{formatTime(timestamp)}</time>}
            {isBounty && (
                <span className="quoted-bounty-badge">
                    <AwardRegular size={ICON_SIZE.caret} />
                    {bountyLabel}
                </span>
            )}
        </div>
    );
}

export function QuoteText({
    text,
    onPid,
    highlightTerms,
}: {
    text: unknown;
    onPid: (pid: number) => void;
    highlightTerms?: readonly string[];
}) {
    return (
        <ExpandableRichText
            text={text}
            onPid={onPid}
            highlightTerms={highlightTerms}
            className="quoted-hole-text"
            collapsedLines={5}
        />
    );
}
