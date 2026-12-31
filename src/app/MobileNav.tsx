import { FeedNavigationButtons } from './FeedNavigationButtons';
import { memo } from 'react';
import type { FeedMode } from '../types';
import { ICON_SIZE } from '../components/iconSizes';
import { AddRegular } from '../components/icons';
import { useSlidingSelection } from '../components/SegmentedControl';

export const MobileNav = memo(function MobileNav({
    mode,
    onSwitchMode,
    onCompose,
}: {
    mode: FeedMode;
    onSwitchMode: (nextMode: FeedMode) => void;
    onCompose: () => void;
}) {
    const nav = useSlidingSelection<HTMLElement>();
    return (
        <nav ref={nav} className="mobile-nav glass-surface" aria-label="移动端导航">
            <FeedNavigationButtons
                mode={mode}
                iconSize={ICON_SIZE.state}
                onSwitchMode={onSwitchMode}
                centerAction={
                    <button
                        type="button"
                        className="mobile-compose"
                        aria-label="发布树洞"
                        aria-haspopup="dialog"
                        aria-controls="feed-composer"
                        onClick={onCompose}
                    >
                        <AddRegular size={ICON_SIZE.illustration} />
                    </button>
                }
            />
        </nav>
    );
});
