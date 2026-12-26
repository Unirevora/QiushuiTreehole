import type { BlockingFilter } from '../../lib/blockingWords';
import { matchesAdvancedQuery, type ParsedQuery } from '../../search';
import type { Hole } from '../../types';

/** A page can overlap both another search branch and previously displayed (locally edited) posts. */
export function mergeFeedItems(current: Hole[], incoming: readonly Hole[]) {
    if (!incoming.length) return current;
    const additions = new Map<number, Hole>();
    for (const hole of incoming) additions.set(hole.pid, hole);
    for (const hole of current) {
        additions.delete(hole.pid);
        if (!additions.size) return current;
    }

    const newestFirst = (left: Hole, right: Hole) => Number(right.timestamp) - Number(left.timestamp);
    const batch = [...additions.values()].sort(newestFirst);
    if (!current.length) return batch;
    const merged = current.concat(batch);
    // A slower search branch may return a newer post than the tail of a previous page.
    return newestFirst(current[current.length - 1], batch[0]) <= 0 ? merged : merged.sort(newestFirst);
}

/** The two predicates only read text. Reuse each slot across appends and likes, even with new objects. */
export function createFeedFilter(query: ParsedQuery, blocking: BlockingFilter) {
    const hideBlocked = blocking.mode === 'hide' && blocking.words.length > 0;
    if (!query.normalizedExcludes.length) {
        return hideBlocked
            ? (holes: Hole[]) => holes.filter((hole) => !blocking.match(hole))
            : (holes: Hole[]) => holes;
    }

    const slots: { text: string; include: boolean }[] = [];
    return (holes: Hole[]) => {
        const visible: Hole[] = [];
        for (let i = 0; i < holes.length; i++) {
            const hole = holes[i];
            let slot = slots[i];
            if (!slot || slot.text !== hole.text) {
                const include =
                    matchesAdvancedQuery(hole.text, query) && (!hideBlocked || !blocking.match(hole));
                slot = slots[i] = { text: hole.text, include };
            }
            if (slot.include) visible.push(hole);
        }
        slots.length = holes.length;
        return visible;
    };
}
