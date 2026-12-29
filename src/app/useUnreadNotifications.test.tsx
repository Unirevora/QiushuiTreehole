// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchUnreadNotificationCount } from '../api';
import { UNREAD_POLL_INTERVAL_MS, useUnreadNotifications } from './useUnreadNotifications';

vi.mock('../api', () => ({ fetchUnreadNotificationCount: vi.fn() }));

const countUnread = vi.mocked(fetchUnreadNotificationCount);

function setVisibility(state: 'visible' | 'hidden') {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
}

async function flush() {
    await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
    });
}

describe('useUnreadNotifications', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        setVisibility('visible');
        countUnread.mockReset();
        countUnread.mockImplementation(async (type) => (type === 'int_msg' ? 2 : 1));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('reads the unread count on mount and on every interval', async () => {
        const { result } = renderHook(() => useUnreadNotifications());
        await flush();

        expect(countUnread).toHaveBeenCalledTimes(2);
        expect(result.current.unreadNotifications).toBe(3);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(UNREAD_POLL_INTERVAL_MS);
        });
        expect(countUnread).toHaveBeenCalledTimes(4);
    });

    it('skips polling while the tab is hidden and catches up when it returns', async () => {
        setVisibility('hidden');
        renderHook(() => useUnreadNotifications());
        await flush();
        expect(countUnread).not.toHaveBeenCalled();

        setVisibility('visible');
        await act(async () => {
            document.dispatchEvent(new Event('visibilitychange'));
            await Promise.resolve();
        });
        await flush();
        expect(countUnread).toHaveBeenCalledTimes(2);
    });

    it('keeps the last known count for a category when its refresh fails', async () => {
        const { result } = renderHook(() => useUnreadNotifications());
        await flush();
        countUnread.mockRejectedValueOnce(new Error('离线')).mockResolvedValueOnce(4);
        await act(result.current.refreshUnreadCount);
        expect(result.current.unreadNotifications).toBe(6);
        countUnread.mockResolvedValueOnce(NaN).mockResolvedValueOnce(-1);
        await act(result.current.refreshUnreadCount);
        expect(result.current.unreadNotifications).toBe(6);
    });

    it('ignores a slower earlier response', async () => {
        let releaseFirst = () => undefined as void;
        countUnread.mockImplementationOnce(
            () => new Promise<number>((resolve) => (releaseFirst = () => resolve(9))),
        );
        const { result } = renderHook(() => useUnreadNotifications());
        await flush();

        await act(async () => {
            await result.current.refreshUnreadCount();
        });
        expect(countUnread.mock.calls[0][1]?.aborted).toBe(true);
        expect(result.current.unreadNotifications).toBe(3);

        await act(async () => {
            releaseFirst();
            await Promise.resolve();
        });
        expect(result.current.unreadNotifications).toBe(3);
    });

    it('cancels both categories while hidden and on unmount, even for late receipts', async () => {
        let resolve!: (value: number) => void;
        countUnread.mockImplementationOnce(() => new Promise((done) => (resolve = done)));
        const { result, unmount } = renderHook(() => useUnreadNotifications());
        const refresh = result.current.refreshUnreadCount;
        const signal = countUnread.mock.calls[0][1];
        expect(signal).toBe(countUnread.mock.calls[1][1]);
        setVisibility('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
        expect(signal?.aborted).toBe(true);
        await act(async () => {
            resolve(20);
            await refresh();
            await vi.advanceTimersByTimeAsync(UNREAD_POLL_INTERVAL_MS);
        });
        expect(countUnread).toHaveBeenCalledTimes(2);
        expect(result.current.unreadNotifications).toBe(0);

        setVisibility('visible');
        countUnread.mockImplementationOnce(() => new Promise((done) => (resolve = done)));
        document.dispatchEvent(new Event('visibilitychange'));
        const resumed = countUnread.mock.calls[2][1];
        expect(resumed?.aborted).toBe(false);
        unmount();
        expect(resumed?.aborted).toBe(true);
        resolve(8);
        await refresh();
        expect(countUnread).toHaveBeenCalledTimes(4);
    });

    it('skips timer ticks during an explicit refresh', async () => {
        const { result } = renderHook(() => useUnreadNotifications());
        await flush();
        let finish!: (value: number) => void;
        countUnread.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
        const refreshing = result.current.refreshUnreadCount();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(UNREAD_POLL_INTERVAL_MS);
        });
        expect(countUnread).toHaveBeenCalledTimes(4);
        await act(async () => {
            finish(5);
            await refreshing;
        });
        expect(result.current.unreadNotifications).toBe(6);
    });
});
