import { displayText } from '../normalize';
import { normalizeSearchText } from '../search';
import type { BlockingWordMode, Hole } from '../types';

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
export function createBlockingFilter(words: string[], mode: BlockingWordMode) {
    const find = compileWords(words);
    const matches = new WeakMap<Partial<Hole>, { text?: string; word?: string }>();
    return {
        words,
        mode,
        match(hole: Partial<Hole>) {
            if (!words.length) return undefined;
            const previous = matches.get(hole);
            if (previous && previous.text === hole.text) return previous.word;
            const word = find(hole.text);
            matches.set(hole, { text: hole.text, word });
            return word;
        },
    };
}
export type BlockingFilter = ReturnType<typeof createBlockingFilter>;
