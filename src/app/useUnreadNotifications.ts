import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUnreadNotificationCount } from '../api';

/** Treehole notifications are not pushed, so the badge is refreshed on a slow timer. */
export const UNREAD_POLL_INTERVAL_MS = 90_000;

export function useUnreadNotifications() {
    const [counts, setCounts] = useState([0, 0]);
    const latestRequest = useRef(0);
    const polling = useRef(false);

    const refreshUnreadCount = useCallback(async () => {
        const request = latestRequest.current + 1;
        latestRequest.current = request;
        const results = await Promise.allSettled([
            fetchUnreadNotificationCount('int_msg'),
            fetchUnreadNotificationCount('sys_msg'),
        ]);
        // A slower earlier request must not overwrite a newer count.
        if (request !== latestRequest.current) return;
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
        const poll = () => {
            if (polling.current || document.visibilityState !== 'visible') return;
            polling.current = true;
            void refreshUnreadCount().finally(() => {
                polling.current = false;
            });
        };
        poll();
        const timer = window.setInterval(poll, UNREAD_POLL_INTERVAL_MS);
        document.addEventListener('visibilitychange', poll);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', poll);
        };
    }, [refreshUnreadCount]);

    return { unreadNotifications: counts[0] + counts[1], refreshUnreadCount };
}
