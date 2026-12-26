import type { TreeholeComment } from '../../types';

/** Pages can overlap when a reply arrives during pagination. Keep the first copy in display order. */
export function mergeCommentPages(current: TreeholeComment[], pages: TreeholeComment[][]) {
    const known = new Set<number>();
    for (const item of current) known.add(item.cid);
    const merged = current.slice();
    for (const items of pages) {
        for (const item of items) {
            if (known.has(item.cid)) continue;
            known.add(item.cid);
            merged.push(item);
        }
    }
    return merged.length === current.length ? current : merged;
}
