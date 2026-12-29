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

/** Cache text exclusions across appends and likes. Local rules can change on a tag or reward edit. */
export function createFeedFilter(query: ParsedQuery, blocking: BlockingFilter) {
    const hideBlocked = blocking.hasHiddenRules;
    if (!query.normalizedExcludes.length) {
        return hideBlocked
            ? (holes: Hole[]) => holes.filter((hole) => !blocking.hides(hole))
            : (holes: Hole[]) => holes;
    }

    // The common case (a like or an append) needs just one indexed comparison. An
    // insertion, removal or interleaved search page can move every subsequent row.
    type Match = { text: string; include: boolean };
    const slots: Match[] = [];
    const matches = new WeakMap<Hole, Match>();
    return (holes: Hole[]) => {
        const visible: Hole[] = [];
        for (let i = 0; i < holes.length; i++) {
            const hole = holes[i];
            let slot = slots[i];
            if (!slot || slot.text !== hole.text) {
                const moved = matches.get(hole);
                if (moved && moved.text === hole.text) slot = moved;
                else {
                    slot = { text: hole.text, include: matchesAdvancedQuery(hole.text, query) };
                    matches.set(hole, slot);
                }
                slots[i] = slot;
            }
            if (slot.include && (!hideBlocked || !blocking.hides(hole))) visible.push(hole);
        }
        slots.length = holes.length;
        return visible;
    };
}
