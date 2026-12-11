import {
    CloseRegular,
    ComputerRegular,
    LayoutBottomOpenRegular,
    MenuRegular,
    MoonRegular,
    NotificationRegular,
    Search2Regular,
    SunRegular,
    WindowsRegular,
} from '@mingcute/react/core-regular';
import { type FormEvent, memo, type RefObject, useEffect, useRef, useState } from 'react';
import { TextWithHoleIds } from '../components/HoleId';
import { IconButton } from '../components/IconButton';
import { AccountMenu } from '../features/account/AccountMenu';
import type { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import type { CommentViewMode, PostingIdentity, ThemeMode } from '../types';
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
    commentViewMode: CommentViewMode;
    onToggleCommentView: () => void;
    themeMode: ThemeMode;
    onCycleTheme: () => void;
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
    commentViewMode,
    onToggleCommentView,
    themeMode,
    onCycleTheme,
}: TopBarProps) {
    const [searchHistoryOpen, setSearchHistoryOpen] = useState(false);
    const scrollEdgeRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const edge = scrollEdgeRef.current;
        if (!edge) return;
        const updateScrolled = () => edge.toggleAttribute('data-scrolled', window.scrollY > 4);
        updateScrolled();
        window.addEventListener('scroll', updateScrolled, { passive: true });
        return () => window.removeEventListener('scroll', updateScrolled);
    }, []);

    const themeIcon =
        themeMode === 'light' ? (
            <SunRegular size={ICON_SIZE.chrome} />
        ) : themeMode === 'dark' ? (
            <MoonRegular size={ICON_SIZE.chrome} />
        ) : (
            <ComputerRegular size={ICON_SIZE.chrome} />
        );
    const themeLabel = themeMode === 'light' ? '浅色' : themeMode === 'dark' ? '深色' : '跟随系统';
    const commentViewLabel = commentViewMode === 'modal' ? '悬浮' : '展开';

    return (
        <header className="topbar">
            <div ref={scrollEdgeRef} className="scroll-edge" aria-hidden="true" />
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
            <form
                className="search-box glass-surface"
                onSubmit={(event) => {
                    onSubmitSearch(event);
                    setSearchHistoryOpen(false);
                }}
                onFocus={() => setSearchHistoryOpen(true)}
                onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setSearchHistoryOpen(false);
                    }
                }}
            >
                <Search2Regular size={ICON_SIZE.chrome} />
                <input
                    ref={searchRef}
                    onClick={() => setSearchHistoryOpen(true)}
                    placeholder="搜索内容或 #洞号"
                    aria-label="搜索树洞"
                    aria-expanded={searchHistoryOpen && recentSearches.length > 0}
                    aria-controls="recent-searches"
                    title="使用 | 或 ｜ 分隔或搜索，使用 -:关键字 排除包含该词的结果"
                />
                <IconButton label="清空搜索" className="search-clear" onClick={onClearSearch}>
                    <CloseRegular size={ICON_SIZE.menu} />
                </IconButton>
                <button type="submit" className="search-submit">
                    搜索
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
                                            setSearchHistoryOpen(false);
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
            <div className="topbar-actions glass-surface">
                <IconButton
                    label={unreadNotifications ? `${unreadNotifications} 条未读消息` : '消息通知'}
                    className={`notification-button ${unreadNotifications ? 'has-unread' : ''}`}
                    onClick={onOpenNotifications}
                >
                    <NotificationRegular size={ICON_SIZE.chrome} />
                    {unreadNotifications > 0 && (
                        <span className="notification-badge">{Math.min(unreadNotifications, 99)}</span>
                    )}
                </IconButton>
                <IconButton label={`评论展示：${commentViewLabel}，点击切换`} onClick={onToggleCommentView}>
                    {commentViewMode === 'modal' ? (
                        <WindowsRegular size={ICON_SIZE.chrome} />
                    ) : (
                        <LayoutBottomOpenRegular size={ICON_SIZE.chrome} />
                    )}
                </IconButton>
                <IconButton label={`外观：${themeLabel}，点击切换`} onClick={onCycleTheme}>
                    {themeIcon}
                </IconButton>
            </div>
        </header>
    );
});
