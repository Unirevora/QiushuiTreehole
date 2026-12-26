import { displayText } from '../normalize';
import { normalizeSearchText } from '../search';
import type { BlockingWordMode, Hole, Tag } from '../types';

export interface ContentFilterOptions {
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

function compileWords(words: readonly string[]) {
    const rules = words
        .map((word) => ({ word, term: normalizeSearchText(word).trim() }))
        .filter(({ term }) => term);
    return (value: unknown) => {
        if (!rules.length) return undefined;
        const text = normalizeSearchText(displayText(value));
        return rules.find(({ term }) => text.includes(term))?.word;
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
    const matches = new WeakMap<Partial<Hole>, { text?: string; word?: string }>();
    function match(hole: Partial<Hole>) {
        if (local.paused || !words.length) return undefined;
        const previous = matches.get(hole);
        if (previous && previous.text === hole.text) return previous.word;
        const word = find(hole.text);
        matches.set(hole, { text: hole.text, word });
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
