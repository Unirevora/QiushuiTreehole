import { displayText } from '../normalize';
import { normalizeSearchText } from '../search';
import type { BlockingWordMode, Hole, Tag } from '../types';

interface ContentFilterOptions {
    paused: boolean;
    hiddenTags: Tag[];
    hideImageOnly: boolean;
    hideCompletedBounties: boolean;
}

export const defaultFilterOptions: ContentFilterOptions = {
    paused: false,
    hiddenTags: [],
    hideImageOnly: false,
    hideCompletedBounties: false,
};

export function parseFilterOptions(value: string | null): ContentFilterOptions {
    try {
        const stored = JSON.parse(value ?? 'null');
        const tags = new Map<number, Tag>();
        if (Array.isArray(stored?.hiddenTags)) {
            for (const tag of stored.hiddenTags) {
                if (
                    Number.isSafeInteger(tag?.id) &&
                    tag.id > 0 &&
                    typeof tag.tag_name === 'string' &&
                    tag.tag_name.trim()
                )
                    tags.set(tag.id, { id: tag.id, tag_name: tag.tag_name.trim() });
            }
        }
        return {
            paused: false,
            hiddenTags: [...tags.values()],
            hideImageOnly: stored?.hideImageOnly === true,
            hideCompletedBounties: stored?.hideCompletedBounties === true,
        };
    } catch {
        return defaultFilterOptions;
    }
}

export function storedFilterOptions({
    hiddenTags,
    hideImageOnly,
    hideCompletedBounties,
}: ContentFilterOptions) {
    return JSON.stringify({ hiddenTags, hideImageOnly, hideCompletedBounties });
}

/** Split only the new text. Existing server entries can contain literal commas. */
export function appendBlockingWords(existing: string[], input: string) {
    if (!input.trim()) return { words: existing, added: 0, duplicates: 0 };
    const seen = new Set(existing.map((word) => normalizeSearchText(word).trim()));
    const additions: string[] = [];
    let duplicates = 0;
    for (const word of input.split(/[\r\n,，|｜]+/).map((item) => item.trim())) {
        const key = normalizeSearchText(word).trim();
        if (!key) continue;
        if (seen.has(key)) {
            duplicates++;
            continue;
        }
        seen.add(key);
        additions.push(word);
    }
    return {
        words: additions.length ? [...existing, ...additions] : existing,
        added: additions.length,
        duplicates,
    };
}

export function sameWords(a: readonly string[], b: readonly string[]) {
    return a === b || (a.length === b.length && a.every((word, index) => word === b[index]));
}

// Keep only the last verdict per live post. A symbol identifies a rule set without
// retaining the whole dictionary. Draft and saved filters can safely alternate.
const recentMatches = new WeakMap<
    Partial<Hole>,
    { raw?: string; text: string; rules: symbol; word?: string }
>();

type Rule = { word: string; term: string };
function prefixMatcher(rules: Rule[]) {
    // Preserve dictionary priority, even when the first word occurs last in a post.
    type Node = { next?: Map<number, Node>; order?: number };
    const root: Node = {};
    for (let order = 0; order < rules.length; order++) {
        let node = root;
        const { term } = rules[order];
        for (let i = 0; i < term.length; i++) {
            const unit = term.charCodeAt(i);
            node.next ??= new Map();
            if (!node.next.has(unit)) node.next.set(unit, {});
            node = node.next.get(unit)!;
        }
        node.order ??= order;
    }
    return (text: string) => {
        let best = rules.length;
        for (let i = 0; i < text.length && best; i++) {
            let node: Node | undefined = root;
            for (let j = i; j < text.length; j++) {
                node = node.next?.get(text.charCodeAt(j));
                if (!node) break;
                if (node.order !== undefined && node.order < best) best = node.order;
            }
        }
        return rules[best]?.word;
    };
}

function compileWords(words: readonly string[]) {
    const rules = words
        .map((word) => ({ word, term: normalizeSearchText(word).trim() }))
        .filter(({ term }) => term);
    // Bound the lookahead at each character, even on long repeated text and repeated terms.
    if (rules.length < 64 || rules.some(({ term }) => term.length > 64))
        return (text: string) => rules.find(({ term }) => text.includes(term))?.word;

    // Avoid building the index at all if the leading words cover the entire feed.
    const leading = rules.slice(0, 4);
    let findRest: ReturnType<typeof prefixMatcher> | undefined;
    return (text: string) => {
        for (const rule of leading) if (text.includes(rule.term)) return rule.word;
        findRest ??= prefixMatcher(rules.slice(leading.length));
        return findRest(text);
    };
}

/** One rule set per preferences snapshot. Hole objects are shared by the feed, cards and discussion view. */
export function createBlockingFilter(
    words: string[],
    mode: BlockingWordMode,
    options?: Partial<ContentFilterOptions>,
    completedBounties?: ReadonlySet<number>,
) {
    const local = { ...defaultFilterOptions, ...options };
    const tagIds = new Set(local.hiddenTags.map((tag) => tag.id));
    const tagNames = new Set(local.hiddenTags.map((tag) => tag.tag_name));
    const hideWords = mode === 'hide' && words.length > 0;
    const hasHiddenRules =
        !local.paused && (hideWords || tagIds.size > 0 || local.hideImageOnly || local.hideCompletedBounties);
    const find = compileWords(words);
    const rules = Symbol();
    function match(hole: Partial<Hole>) {
        if (local.paused || !words.length) return undefined;
        const previous = recentMatches.get(hole);
        if (previous && previous.raw === hole.text) {
            if (previous.rules !== rules) {
                previous.word = find(previous.text);
                previous.rules = rules;
            }
            return previous.word;
        }
        const text = normalizeSearchText(hole.text);
        const word = find(text);
        recentMatches.set(hole, { raw: hole.text, text, rules, word });
        return word;
    }
    function hides(hole: Partial<Hole>) {
        if (!hasHiddenRules) return false;
        if (local.hideImageOnly && hole.type === 'image' && !displayText(hole.text).trim()) return true;
        if (local.hideCompletedBounties) {
            if (Number(hole.kind) === 1 && Number(hole.has_reward_good) === 1) return true;
            // Notifications and embedded quotes may still carry the pre-acceptance snapshot.
            if (hole.pid !== undefined && completedBounties?.has(hole.pid)) return true;
        }
        if (tagIds.size) {
            const id = hole.label_info?.id;
            if (id ? tagIds.has(Number(id)) : tagNames.has(hole.label_info?.tag_name || hole.tag || ''))
                return true;
        }
        return hideWords && Boolean(match(hole));
    }
    return { words, mode, local, hasHiddenRules, match, hides, completedBounties };
}
export type BlockingFilter = ReturnType<typeof createBlockingFilter> & {
    recordCompletedBounty?: (pid: number) => void;
};
