import { BookmarkRegular, CoinRegular, Home4Regular, User4Regular } from '../components/icons';
import type { FeedMode } from '../types';

export const destinations = [
    { mode: 'latest', label: '最新', Icon: Home4Regular },
    { mode: 'bookmarks', label: '关注', Icon: BookmarkRegular },
    { mode: 'bounty', label: '悬赏', Icon: CoinRegular },
    { mode: 'mine', label: '我的', Icon: User4Regular },
] as const;

export function FeedNavigationButtons({
    mode,
    iconSize,
    onSwitchMode,
}: {
    mode: FeedMode;
    iconSize: number;
    onSwitchMode: (mode: FeedMode) => void;
}) {
    return destinations.map(({ mode: destination, label, Icon }) => (
        <button
            key={destination}
            type="button"
            aria-current={mode === destination ? 'page' : undefined}
            onClick={() => onSwitchMode(destination)}
        >
            <Icon size={iconSize} />
            <span>{label}</span>
        </button>
    ));
}
