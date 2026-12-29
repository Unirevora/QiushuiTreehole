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

function openCenter(initial = createBlockingFilter(['广告'], 'hide')) {
    const events = { onReadChanged: vi.fn(), onClose: vi.fn(), onCopyPid: vi.fn(), onOpenHole: vi.fn() };
    const content = (blocking: typeof initial) => <NotificationCenter open {...events} blocking={blocking} />;
    const { rerender } = render(content(initial));
    return { ...events, changeFilter: (filter: typeof initial) => rerender(content(filter)) };
}

it('applies hide and collapse to notification previews without opening the post on reveal', async () => {
    const { changeFilter, onOpenHole } = openCenter();
    await screen.findByText('新回复');
    expect(screen.queryByText('广告原文')).toBeNull();
    changeFilter(createBlockingFilter(['广告'], 'collapse'));
    expect(screen.queryByText('广告原文')).toBeNull();
    fireEvent.click(screen.getByText('查看原文'));
    expect(screen.getByText('广告原文')).toBeTruthy();
    expect(onOpenHole).not.toHaveBeenCalled();
});

it('hides locally excluded quotes and respects a temporary pause', async () => {
    vi.mocked(fetchNotifications).mockResolvedValueOnce({
        items: [
            {
                id: 8,
                body: { contents: '新回复' },
                hole_info: { pid: 42, text: '已采纳', kind: 1, has_reward_good: 1 },
            },
        ],
        total: 1,
        lastPage: 1,
    });
    const rules = { hideCompletedBounties: true };
    const { changeFilter } = openCenter(createBlockingFilter([], 'collapse', rules));
    await screen.findByText('新回复');
    expect(screen.queryByText('已采纳')).toBeNull();
    changeFilter(createBlockingFilter([], 'collapse', { ...rules, paused: true }));
    expect(screen.getByText('已采纳')).toBeTruthy();
});

it('filters stale notifications by a bounty accepted on this page, even with only a PID', async () => {
    vi.mocked(fetchNotifications).mockResolvedValueOnce({
        items: [{ id: 8, pid: 42, body: { contents: '通知内容' } }],
        total: 1,
        lastPage: 1,
    });
    const completed = new Set([42]);
    const rules = { hideCompletedBounties: true };
    const { changeFilter } = openCenter(createBlockingFilter([], 'collapse', rules, completed));
    await screen.findByText('通知内容');
    expect(screen.queryByText('#42')).toBeNull();
    changeFilter(createBlockingFilter([], 'collapse', { ...rules, paused: true }, completed));
    expect(screen.getByText('#42')).toBeTruthy();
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

it('marks only the successful category and refreshes the badge after partial success', async () => {
    const { onReadChanged } = openCenter();
    const reply = await screen.findByText('新回复');
    vi.mocked(markNotificationsRead).mockResolvedValueOnce().mockRejectedValueOnce(new Error('离线'));
    fireEvent.click(screen.getByText('全部已读'));
    expect(await screen.findByText(/系统通知标记已读失败/)).toBeTruthy();
    expect(reply.closest('article')?.classList.contains('unread')).toBe(false);
    expect(onReadChanged).toHaveBeenCalledOnce();
});

it('does not let a previous tab’s receipt overwrite the new list or its error', async () => {
    const { onReadChanged } = openCenter();
    await screen.findByText('新回复');
    let finish!: () => void;
    vi.mocked(markNotificationsRead)
        .mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)))
        .mockResolvedValueOnce()
        .mockRejectedValueOnce(new Error('离线'));
    const markAll = screen.getByText('全部已读');
    fireEvent.click(markAll);
    fireEvent.click(markAll);
    expect(markNotificationsRead).toHaveBeenCalledTimes(2);
    vi.mocked(fetchNotifications).mockResolvedValueOnce({
        items: [{ id: 9, content: '刚收到的通知', is_read: 0 }],
        total: 1,
        lastPage: 1,
    });
    fireEvent.click(screen.getByRole('tab', { name: '系统通知' }));
    await screen.findByText('系统通知标记已读失败');
    await act(async () => finish());
    expect(screen.getByText('刚收到的通知').closest('article')?.classList.contains('unread')).toBe(true);
    expect(screen.getByText('系统通知标记已读失败')).toBeTruthy();
    expect(onReadChanged).toHaveBeenCalledOnce();
});

it('keeps the first copy of overlapping notifications, including their local read state', async () => {
    vi.mocked(fetchNotifications)
        .mockResolvedValueOnce({
            items: [{ id: 1, body: { contents: '首条' } }],
            total: 2,
            lastPage: 2,
        })
        .mockResolvedValueOnce({
            items: [
                { id: 1, body: { contents: '重复首条' } },
                { id: 2, body: { contents: '次条' } },
                { id: 2, body: { contents: '重复次条' } },
            ],
            total: 2,
            lastPage: 2,
        });
    vi.mocked(markNotificationsRead).mockResolvedValue();
    openCenter();
    await screen.findByText('首条');
    await act(async () => {
        fireEvent.click(screen.getByText('全部已读'));
    });
    fireEvent.click(screen.getByText('查看更多'));
    await screen.findByText('次条');
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('首条').closest('article')?.classList.contains('unread')).toBe(false);
});
