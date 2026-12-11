import { BookmarkRegular, CoinRegular, Home4Regular, User4Regular } from '@mingcute/react/core-regular';
import { memo } from 'react';
import type { FeedMode } from '../types';
import { ICON_SIZE } from '../components/iconSizes';

export const MobileNav = memo(function MobileNav({
    mode,
    onSwitchMode,
}: {
    mode: FeedMode;
    onSwitchMode: (nextMode: FeedMode) => void;
}) {
    return (
        <nav className="mobile-nav glass-surface" aria-label="移动端导航">
            <button
                type="button"
                className={mode === 'latest' ? 'active' : ''}
                onClick={() => onSwitchMode('latest')}
            >
                <Home4Regular size={ICON_SIZE.mobile} />
                <span>最新</span>
            </button>
            <button
                type="button"
                className={mode === 'bookmarks' ? 'active' : ''}
                onClick={() => onSwitchMode('bookmarks')}
            >
                <BookmarkRegular size={ICON_SIZE.mobile} />
                <span>关注</span>
            </button>
            <button
                type="button"
                className={mode === 'bounty' ? 'active' : ''}
                onClick={() => onSwitchMode('bounty')}
            >
                <CoinRegular size={ICON_SIZE.mobile} />
                <span>悬赏</span>
            </button>
            <button
                type="button"
                className={mode === 'mine' ? 'active' : ''}
                onClick={() => onSwitchMode('mine')}
            >
                <User4Regular size={ICON_SIZE.mobile} />
                <span>我的</span>
            </button>
        </nav>
    );
});
