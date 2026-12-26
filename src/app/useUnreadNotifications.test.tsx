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
        expect(result.current.unreadNotifications).toBe(3);

        await act(async () => {
            releaseFirst();
            await Promise.resolve();
        });
        expect(result.current.unreadNotifications).toBe(3);
    });
});
