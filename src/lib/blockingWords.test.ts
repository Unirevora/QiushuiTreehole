import { describe, expect, it } from 'vitest';
import type { Hole } from '../types';
import { createBlockingFilter } from './blockingWords';

function makeHole(text: string): Hole {
    return {
        pid: 1,
        text,
        type: 'text',
        timestamp: 1_700_000_000,
        likenum: 0,
        reply: 0,
        is_follow: 0,
    };
}

describe('blockingWords', () => {
    it('matches case-insensitively and across NFKC width forms', () => {
        const hole = makeHole('推荐一个 ＡＩ 工具，GPT 很强');
        expect(createBlockingFilter(['gpt'], 'hide').match(hole)).toBe('gpt');
        expect(createBlockingFilter(['不存在', 'ai'], 'collapse').match(hole)).toBe('ai');
        expect(createBlockingFilter(['其他'], 'hide').match(hole)).toBeUndefined();
    });
});

it('reuses compiled rules, preserves first-match spelling, and follows edits to the text', () => {
    const filter = createBlockingFilter([' ', ' ＡＩ ', 'ai'], 'hide');
    const post = makeHole('ai');
    expect(filter.match(post)).toBe(' ＡＩ ');
    expect(filter.match(post)).toBe(' ＡＩ ');
    post.text = 'not present';
    expect(filter.match(post)).toBeUndefined();
    expect(createBlockingFilter(['not'], 'collapse').match(post)).toBe('not');
});
