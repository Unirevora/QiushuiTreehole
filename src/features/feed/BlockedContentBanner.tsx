import { ShieldRegular } from '@mingcute/react/core-regular';
import { ICON_SIZE } from '../../components/iconSizes';
import { PostBanner } from '../../components/PostBanner';

export function BlockedContentBanner({
    word,
    quoted = false,
    onReveal,
}: {
    word: string;
    quoted?: boolean;
    onReveal: () => void;
}) {
    return (
        <PostBanner
            className="blocked-content"
            icon={<ShieldRegular size={ICON_SIZE.chrome} />}
            onClick={(event) => event.stopPropagation()}
        >
            <strong>
                {quoted ? '引用内容' : '内容'}包含屏蔽词「{word}」
            </strong>
            <button type="button" onClick={onReveal}>
                查看原文
            </button>
        </PostBanner>
    );
}
