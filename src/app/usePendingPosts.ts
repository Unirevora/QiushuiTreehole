import { useCallback, useRef, useState } from 'react';

// Guard duplicate clicks synchronously, including clicks from another view of the
// same post. A group edit needs exclusive access while memberships are changing.
type Target = number | 'groups';
export function usePendingPosts() {
    const [pending, setPending] = useState<ReadonlySet<Target>>(() => new Set());
    const active = useRef(pending);
    const begin = useCallback((target: Target) => {
        const current = active.current;
        if (current.has(target) || current.has('groups') || (target === 'groups' && current.size)) return;
        active.current = new Set(current).add(target);
        setPending(active.current);
        return () => {
            const next = new Set(active.current);
            next.delete(target);
            active.current = next;
            setPending(next);
        };
    }, []);
    const isPending = useCallback(
        (pid?: number) => (pid === undefined ? pending.size > 0 : pending.has('groups') || pending.has(pid)),
        [pending],
    );
    return { isPending, begin };
}
