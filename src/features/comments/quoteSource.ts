import type { TreeholeComment } from '../../types';
import { commentSender, commentAuthorKey, commentIdentity } from '../../lib/presentation';

/** Prefer the quoted comment's ID. A display name alone may refer to multiple authors. */
export function anonymousQuoteAuthors(comments: readonly TreeholeComment[]) {
    const byId = new Map<number, string>();
    const byName = new Map<string, string>();
    for (const comment of comments) {
        const { label, anonymous } = commentIdentity(comment, true);
        byId.set(comment.cid, anonymous);
        const previous = byName.get(label);
        byName.set(label, previous && previous !== anonymous ? '洞友' : anonymous);
    }
    return (quote: NonNullable<TreeholeComment['quote']>) =>
        (quote.cid ? byId.get(quote.cid) : undefined) ?? byName.get(quote.name_tag);
}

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
