import { BookmarkRegular, CoinRegular, Home4Regular, User4Regular } from '@mingcute/react/core-regular';
import { memo } from 'react';
import type { FeedMode } from '../types';
import { ICON_SIZE } from '../components/iconSizes';
import { useSlidingSelection } from '../components/SegmentedControl';

export const MobileNav = memo(function MobileNav({
    mode,
    onSwitchMode,
}: {
    mode: FeedMode;
    onSwitchMode: (nextMode: FeedMode) => void;
}) {
    const nav = useSlidingSelection<HTMLElement>();
    return (
        <nav ref={nav} className="mobile-nav glass-surface" aria-label="移动端导航">
            <button
                type="button"
                aria-current={mode === 'latest' ? 'page' : undefined}
                onClick={() => onSwitchMode('latest')}
            >
                <Home4Regular size={ICON_SIZE.mobile} />
                <span>最新</span>
            </button>
            <button
                type="button"
                aria-current={mode === 'bookmarks' ? 'page' : undefined}
                onClick={() => onSwitchMode('bookmarks')}
            >
                <BookmarkRegular size={ICON_SIZE.mobile} />
                <span>关注</span>
            </button>
            <button
                type="button"
                aria-current={mode === 'bounty' ? 'page' : undefined}
                onClick={() => onSwitchMode('bounty')}
            >
                <CoinRegular size={ICON_SIZE.mobile} />
                <span>悬赏</span>
            </button>
            <button
                type="button"
                aria-current={mode === 'mine' ? 'page' : undefined}
                onClick={() => onSwitchMode('mine')}
            >
                <User4Regular size={ICON_SIZE.mobile} />
                <span>我的</span>
            </button>
        </nav>
    );
});
