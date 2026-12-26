// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { fetchNotifications, markNotificationRead, markNotificationsRead } from '../../api';
import { createBlockingFilter } from '../../lib/blockingWords';
import { NotificationCenter } from './NotificationCenter';

vi.mock('../../api', () => ({
    fetchNotifications: vi.fn(),
    markNotificationRead: vi.fn(),
    markNotificationsRead: vi.fn(),
}));

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchNotifications).mockResolvedValue({
        items: [{ id: 8, body: { type: 5, contents: '新回复' }, hole_info: { pid: 42, text: '广告原文' } }],
        total: 1,
        lastPage: 1,
    });
});

function openCenter() {
    const events = { onReadChanged: vi.fn(), onClose: vi.fn(), onCopyPid: vi.fn(), onOpenHole: vi.fn() };
    const content = (mode: 'hide' | 'collapse') => (
        <NotificationCenter open {...events} blocking={createBlockingFilter(['广告'], mode)} />
    );
    const { rerender } = render(content('hide'));
    return { ...events, collapse: () => rerender(content('collapse')) };
}

it('applies hide and collapse to notification previews without opening the post on reveal', async () => {
    const { collapse, onOpenHole } = openCenter();
    await screen.findByText('新回复');
    expect(screen.queryByText('广告原文')).toBeNull();
    collapse();
    expect(screen.queryByText('广告原文')).toBeNull();
    fireEvent.click(screen.getByText('查看原文'));
    expect(screen.getByText('广告原文')).toBeTruthy();
    expect(onOpenHole).not.toHaveBeenCalled();
});

it('opens immediately and refreshes unread totals only after receipt confirmation', async () => {
    let acknowledge!: () => void;
    vi.mocked(markNotificationRead).mockReturnValueOnce(
        new Promise<void>((resolve) => {
            acknowledge = resolve;
        }),
    );
    const { onOpenHole, onClose, onReadChanged } = openCenter();
    fireEvent.click(await screen.findByText('新回复'));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onOpenHole).toHaveBeenCalledWith(42);
    expect(onReadChanged).not.toHaveBeenCalled();
    await act(async () => acknowledge());
    expect(onReadChanged).toHaveBeenCalledOnce();
    expect(onOpenHole).toHaveBeenCalledOnce();
});

it('keeps system messages visible if marking them read fails', async () => {
    openCenter();
    await screen.findByText('新回复');
    vi.mocked(fetchNotifications).mockResolvedValueOnce({
        items: [{ id: 9, content: '系统消息' }],
        total: 1,
        lastPage: 1,
    });
    vi.mocked(markNotificationsRead).mockRejectedValueOnce(new Error('离线'));
    fireEvent.click(screen.getByRole('tab', { name: '系统通知' }));
    expect(await screen.findByText('系统通知标记已读失败')).toBeTruthy();
    expect(screen.getByText('系统消息')).toBeTruthy();
    expect(screen.queryByText('新回复')).toBeNull();
});
