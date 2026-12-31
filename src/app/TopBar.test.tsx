// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MobileLayout } from '../lib/useMediaQuery';
import type { RefObject } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TopBar, type TopBarProps } from './TopBar';

function renderTopBar(overrides: Partial<TopBarProps> = {}, mobile = false) {
    const handlers = {
        onToggleMobileMenu: vi.fn(),
        onAccountMenuOpenChange: vi.fn(),
        onNotice: vi.fn(),
        onOpenScores: vi.fn(),
        onSubmitSearch: vi.fn((event: { preventDefault: () => void }) => event.preventDefault()),
        onSelectRecentSearch: vi.fn(),
        onRemoveRecentSearch: vi.fn(),
        onClearRecentSearches: vi.fn(),
        onClearSearch: vi.fn(),
        onOpenNotifications: vi.fn(),
        onCycleTheme: vi.fn(),
    };
    const props: TopBarProps = {
        mobileMenuOpen: false,
        accountMenuOpen: false,
        accountState: { account: undefined, loading: false, error: '', refresh: vi.fn() },
        postingIdentities: [],
        identitiesLoading: false,
        identitiesError: '',
        searchRef: { current: null } as RefObject<HTMLInputElement | null>,
        recentSearches: ['机器学习', '未名湖'],
        unreadNotifications: 0,
        themeMode: 'system',
        ...handlers,
        ...overrides,
    };
    const { container } = render(
        <MobileLayout value={mobile}>
            <TopBar {...props} />
        </MobileLayout>,
    );
    return { ...handlers, container, input: screen.getByLabelText('搜索树洞') };
}

describe('TopBar search history', () => {
    it('releases focus after a mobile search and leaves the theme toggle to the drawer', () => {
        const { input, onSubmitSearch } = renderTopBar({}, true);
        expect(screen.queryByRole('button', { name: /外观：/ })).toBeNull();
        act(() => input.focus());
        expect(screen.getByLabelText('最近搜索')).toBeTruthy();
        fireEvent.submit(input.closest('form')!);
        expect(onSubmitSearch).toHaveBeenCalledOnce();
        expect(document.activeElement).not.toBe(input);
        expect(screen.queryByLabelText('最近搜索')).toBeNull();
    });

    it('shows recent searches while the field has focus', () => {
        const { input } = renderTopBar();
        expect(screen.queryByLabelText('最近搜索')).toBeNull();

        fireEvent.focus(input);
        expect(screen.getByLabelText('最近搜索').textContent).toContain('机器学习');
        expect(input.getAttribute('aria-expanded')).toBe('true');
    });

    it('reuses a recent search and closes the list', () => {
        const { input, onSelectRecentSearch } = renderTopBar();
        fireEvent.focus(input);
        fireEvent.click(screen.getByRole('button', { name: '机器学习' }));

        expect(onSelectRecentSearch).toHaveBeenCalledWith('机器学习');
        expect(screen.queryByLabelText('最近搜索')).toBeNull();
    });

    it('removes a single entry and clears the rest', () => {
        const { input, onRemoveRecentSearch, onClearRecentSearches } = renderTopBar();
        fireEvent.focus(input);
        fireEvent.click(screen.getByRole('button', { name: '删除搜索记录：未名湖' }));
        expect(onRemoveRecentSearch).toHaveBeenCalledWith('未名湖');

        fireEvent.click(screen.getByRole('button', { name: '清除' }));
        expect(onClearRecentSearches).toHaveBeenCalledTimes(1);
    });

    it('hides the list when focus leaves the search box', () => {
        const { input } = renderTopBar();
        fireEvent.focus(input);
        fireEvent.focusOut(input, { relatedTarget: document.body });

        expect(screen.queryByLabelText('最近搜索')).toBeNull();
    });

    it('marks the notification button with the unread count', () => {
        renderTopBar({ unreadNotifications: 12 });
        expect(screen.queryByRole('button', { name: /评论展示/ })).toBeNull();
        expect(screen.getByRole('button', { name: /外观：/ })).toBeTruthy();
        expect(screen.getByRole('button', { name: '12 条未读消息' })).toBeTruthy();
        expect(screen.getByText('12')).toBeTruthy();
    });
});
