import {
    CloseRegular,
    ComputerRegular,
    MenuRegular,
    MoonRegular,
    NotificationRegular,
    Search2Regular,
    SunRegular,
} from '../components/icons';
import { type FormEvent, memo, type RefObject, useContext, useState } from 'react';
import { MobileLayout } from '../lib/useMediaQuery';
import { useSearchHints } from './useSearchHints';
import { TextWithHoleIds } from '../components/HoleId';
import { IconButton } from '../components/IconButton';
import { AccountMenu } from '../features/account/AccountMenu';
import type { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import type { PostingIdentity, ThemeMode } from '../types';
import { ICON_SIZE } from '../components/iconSizes';

export interface TopBarProps {
    mobileMenuOpen: boolean;
    onToggleMobileMenu: () => void;
    accountMenuOpen: boolean;
    onAccountMenuOpenChange: (open: boolean) => void;
    accountState: ReturnType<typeof useTreeholeAccount>;
    postingIdentities: PostingIdentity[];
    identitiesLoading: boolean;
    identitiesError: string;
    onNotice: (message: string) => void;
    onOpenScores: () => void;
    searchRef: RefObject<HTMLInputElement | null>;
    recentSearches: string[];
    onSubmitSearch: (event: FormEvent) => void;
    onSelectRecentSearch: (source: string) => void;
    onRemoveRecentSearch: (source: string) => void;
    onClearRecentSearches: () => void;
    onClearSearch: () => void;
    unreadNotifications: number;
    onOpenNotifications: () => void;
    themeMode: ThemeMode;
    onCycleTheme: () => void;
}

export function ThemeButton({ themeMode, onCycleTheme }: Pick<TopBarProps, 'themeMode' | 'onCycleTheme'>) {
    const mobile = useContext(MobileLayout);
    const Icon = themeMode === 'light' ? SunRegular : themeMode === 'dark' ? MoonRegular : ComputerRegular;
    const themeLabel = themeMode === 'light' ? '浅色' : themeMode === 'dark' ? '深色' : '跟随系统';
    return (
        <IconButton label={`外观：${themeLabel}，点击切换`} className="theme-button" onClick={onCycleTheme}>
            <Icon size={ICON_SIZE.chrome} />
            {mobile && <span>{themeLabel}</span>}
        </IconButton>
    );
}

export const TopBar = memo(function TopBar({
    mobileMenuOpen,
    onToggleMobileMenu,
    accountMenuOpen,
    onAccountMenuOpenChange,
    accountState,
    postingIdentities,
    identitiesLoading,
    identitiesError,
    onNotice,
    onOpenScores,
    searchRef,
    recentSearches,
    onSubmitSearch,
    onSelectRecentSearch,
    onRemoveRecentSearch,
    onClearRecentSearches,
    onClearSearch,
    unreadNotifications,
    onOpenNotifications,
    themeMode,
    onCycleTheme,
}: TopBarProps) {
    const [searchHistoryOpen, setSearchHistoryOpen] = useState(false);

    useSearchHints(searchRef);

    const mobile = useContext(MobileLayout);
    const finishSearch = () => {
        setSearchHistoryOpen(false);
        if (mobile) searchRef.current?.blur();
    };

    return (
        <header className="topbar">
            <AccountMenu
                mobile
                open={accountMenuOpen}
                state={accountState}
                onNotice={onNotice}
                identities={postingIdentities}
                identitiesLoading={identitiesLoading}
                identitiesError={identitiesError}
                onOpenChange={onAccountMenuOpenChange}
                onOpenScores={onOpenScores}
            />
            <form
                className="search-box glass-surface"
                onSubmit={(event) => {
                    onSubmitSearch(event);
                    finishSearch();
                }}
                onKeyDown={(event) => {
                    if (mobile && event.key === 'Escape') finishSearch();
                }}
                onFocus={() => setSearchHistoryOpen(true)}
                onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setSearchHistoryOpen(false);
                    }
                }}
            >
                <input
                    ref={searchRef}
                    enterKeyHint="search"
                    onClick={() => setSearchHistoryOpen(true)}
                    aria-label="搜索树洞"
                    aria-expanded={searchHistoryOpen && recentSearches.length > 0}
                    aria-controls="recent-searches"
                    title="使用 | 或 ｜ 分隔或搜索，使用 -:关键字 排除包含该词的结果"
                />
                <IconButton label="清空搜索" className="search-clear" onClick={onClearSearch}>
                    <CloseRegular size={ICON_SIZE.menu} />
                </IconButton>
                <button type="submit" className="search-submit" aria-label="搜索" title="搜索">
                    <Search2Regular size={ICON_SIZE.chrome} />
                </button>
                {searchHistoryOpen && recentSearches.length > 0 && (
                    <div
                        id="recent-searches"
                        className="search-history glass-surface"
                        aria-label="最近搜索"
                        onMouseDown={(event) => {
                            // Safari can blur the input and close the menu before a button's click.
                            if (event.button === 0) event.preventDefault();
                        }}
                    >
                        <div className="search-history-heading">
                            <span>最近搜索</span>
                            <button
                                type="button"
                                onClick={() => {
                                    searchRef.current?.focus({ preventScroll: true });
                                    onClearRecentSearches();
                                }}
                            >
                                清除
                            </button>
                        </div>
                        <div className="search-history-list">
                            {recentSearches.map((query) => (
                                <div key={query} className="search-history-row">
                                    <button
                                        type="button"
                                        className="search-history-query"
                                        title={query}
                                        onClick={() => {
                                            onSelectRecentSearch(query);
                                            finishSearch();
                                        }}
                                    >
                                        <Search2Regular size={ICON_SIZE.compact} />
                                        <span>
                                            <TextWithHoleIds text={query} barePid />
                                        </span>
                                    </button>
                                    <IconButton
                                        label={`删除搜索记录：${query}`}
                                        title="删除这条记录"
                                        data-tooltip={undefined}
                                        onClick={() => {
                                            searchRef.current?.focus({ preventScroll: true });
                                            onRemoveRecentSearch(query);
                                        }}
                                    >
                                        <CloseRegular size={ICON_SIZE.compact} />
                                    </IconButton>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </form>
            {!mobile && (
                <div className="topbar-actions glass-surface">
                    <ThemeButton themeMode={themeMode} onCycleTheme={onCycleTheme} />
                </div>
            )}
            <div className="topbar-actions glass-surface">
                <IconButton
                    label={unreadNotifications ? `${unreadNotifications} 条未读消息` : '消息通知'}
                    className={`notification-button ${unreadNotifications ? 'has-unread' : ''}`}
                    onClick={onOpenNotifications}
                >
                    <NotificationRegular size={mobile ? ICON_SIZE.mobile : ICON_SIZE.chrome} />
                    {unreadNotifications > 0 && (
                        <span className="notification-badge">{Math.min(unreadNotifications, 99)}</span>
                    )}
                </IconButton>
            </div>
            {mobile && (
                <IconButton
                    label={mobileMenuOpen ? '关闭菜单' : '打开菜单'}
                    className="mobile-menu-button"
                    aria-expanded={mobileMenuOpen}
                    onClick={(event) => {
                        event.stopPropagation();
                        onToggleMobileMenu();
                    }}
                >
                    {mobileMenuOpen ? (
                        <CloseRegular size={ICON_SIZE.mobile} />
                    ) : (
                        <MenuRegular size={ICON_SIZE.mobile} />
                    )}
                </IconButton>
            )}
        </header>
    );
});
