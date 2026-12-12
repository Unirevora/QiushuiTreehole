import { FeedNavigationButtons } from './FeedNavigationButtons';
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
            <FeedNavigationButtons mode={mode} iconSize={ICON_SIZE.mobile} onSwitchMode={onSwitchMode} />
        </nav>
    );
});
