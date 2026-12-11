import type { TreeholeComment } from '../../types';
import { commentSender, commentAuthorKey } from '../../lib/presentation';

/** A legacy text quote is valid only when its author/text pair is unambiguous across pages. */
export function createQuoteSourceFinder(cid: number, quote: NonNullable<TreeholeComment['quote']>) {
    const text = quote.text.trim();
    let match: TreeholeComment | undefined;
    return (items: TreeholeComment[], morePages = false) => {
        if (quote.cid) return items.find((item) => item.cid === quote.cid && item.cid !== cid);
        if (!text) return null;
        for (const item of items) {
            if (
                item.cid === cid ||
                item.text.trim() !== text ||
                ![commentSender(item), item.name_tag, commentAuthorKey(item)].includes(quote.name_tag)
            )
                continue;
            if (match && match.cid !== item.cid) return null;
            match = item;
        }
        return morePages ? undefined : match;
    };
}
