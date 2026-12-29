import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUnreadNotificationCount } from '../api';

/** Treehole notifications are not pushed, so the badge is refreshed on a slow timer. */
export const UNREAD_POLL_INTERVAL_MS = 90_000;

export function useUnreadNotifications() {
    const [counts, setCounts] = useState([0, 0]);
    const pending = useRef<AbortController | null>(null);
    const enabled = useRef(false);

    const refreshUnreadCount = useCallback(async () => {
        if (!enabled.current) return;
        // A read receipt invalidates counts requested before it was acknowledged.
        pending.current?.abort();
        const request = new AbortController();
        pending.current = request;
        const results = await Promise.allSettled([
            fetchUnreadNotificationCount('int_msg', request.signal),
            fetchUnreadNotificationCount('sys_msg', request.signal),
        ]);
        if (request.signal.aborted) return;
        pending.current = null;
        setCounts((previous) => {
            const next = results.map((result, i) =>
                result.status === 'fulfilled' && Number.isSafeInteger(result.value) && result.value >= 0
                    ? result.value
                    : previous[i],
            );
            return next.every((value, i) => value === previous[i]) ? previous : next;
        });
    }, []);

    useEffect(() => {
        let timer: number;
        const stop = () => {
            enabled.current = false;
            window.clearInterval(timer);
            pending.current?.abort();
            pending.current = null;
        };
        const syncVisibility = () => {
            if (document.visibilityState !== 'visible') return stop();
            if (enabled.current) return;
            enabled.current = true;
            void refreshUnreadCount();
            timer = window.setInterval(() => {
                if (!pending.current) void refreshUnreadCount();
            }, UNREAD_POLL_INTERVAL_MS);
        };
        syncVisibility();
        document.addEventListener('visibilitychange', syncVisibility);
        return () => {
            stop();
            document.removeEventListener('visibilitychange', syncVisibility);
        };
    }, [refreshUnreadCount]);

    return { unreadNotifications: counts[0] + counts[1], refreshUnreadCount };
}
