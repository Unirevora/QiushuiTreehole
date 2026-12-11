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
    const matches = new WeakMap<Hole, { text: string; word?: string }>();
    return {
        words,
        mode,
        match(hole: Hole) {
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

export function findBlockingWord(holeOrText: unknown, words: readonly string[]) {
    const text =
        holeOrText && typeof holeOrText === 'object' && 'text' in holeOrText ? holeOrText.text : holeOrText;
    return compileWords(words)(text);
}

export function containsBlockingWord(hole: Hole, words: readonly string[]) {
    return Boolean(findBlockingWord(hole, words));
}
