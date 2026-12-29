import { describe, expect, it } from 'vitest';
import type { Hole } from '../types';
import {
    appendBlockingWords,
    createBlockingFilter,
    defaultFilterOptions,
    parseFilterOptions,
} from './blockingWords';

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
    it('matches large overlapping lists in original order across edits, newly added words and mode changes', () => {
        const words = [
            '社团',
            '选课',
            '借书',
            '找人',
            ' 课表ＡＩ ',
            '课',
            '🪴',
            '课表ai',
            ' ',
            ...Array.from({ length: 200 }, (_, i) => '课程' + i),
        ];
        const filter = createBlockingFilter(words, 'collapse');
        const hole = makeHole('🪴 有人要课表ai吗');
        expect(filter.match(hole)).toBe(' 课表ＡＩ ');
        hole.text = '还有🪴';
        expect(filter.match(hole)).toBe('🪴');
        hole.text = '今天天气很好';
        expect(filter.match(hole)).toBeUndefined();
        const preview = createBlockingFilter(['天气', ...words], 'hide');
        expect(preview.hides(hole)).toBe(true);
        expect(filter.match(hole)).toBeUndefined();
        expect(preview.match(hole)).toBe('天气');
    });

    it('matches the original literal lookup across short, overlapping and very long terms', () => {
        const terms = ['a', 'b', 'c', 'd', '📖课程', '课', '课程', '📖', '[', '...', '游戏'];
        const filler = Array.from({ length: 256 }, (_, i) => '不存在' + i);
        const longTerm = '选'.repeat(4096) + '课';
        for (const words of [terms, [...terms, ...filler], [longTerm, ...terms, ...filler]]) {
            const filter = createBlockingFilter(words, 'hide');
            for (const text of ['课📖课程', '📖课程a', '📖[...', '[]', 'ABC', '无匹配', longTerm]) {
                const first = words.find((word) => text.toLowerCase().includes(word));
                expect(filter.match(makeHole(text))).toBe(first);
            }
        }
    });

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

it('splits only new words and reports normalized duplicates without changing the original spelling', () => {
    expect(appendBlockingWords(['市场,活动', 'GPT'], 'gpt，跳蚤市场|ＡＩ\r\n排队,ai｜排队')).toEqual({
        words: ['市场,活动', 'GPT', '跳蚤市场', 'ＡＩ', '排队'],
        added: 3,
        duplicates: 3,
    });
});

it('always hides local rules independently of the word list and collapse setting', () => {
    const options = {
        hiddenTags: [{ id: 6, tag_name: '二手' }],
        hideImageOnly: true,
        hideCompletedBounties: true,
    };
    const filter = createBlockingFilter([], 'collapse', options);
    expect(filter.hasHiddenRules).toBe(true);
    expect(filter.hides({ tag: '二手' })).toBe(true);
    expect(filter.hides({ label_info: { id: 6, tag_name: '闲置' } })).toBe(true);
    expect(filter.hides({ label_info: { id: 7, tag_name: '二手' } })).toBe(false);
    expect(filter.hides({ type: 'image', text: '  ' })).toBe(true);
    expect(filter.hides({ type: 'image', text: '图注' })).toBe(false);
    expect(filter.hides({ kind: 1, has_reward_good: 1 })).toBe(true);
    expect(filter.hides({ kind: 1, has_reward_good: 0 })).toBe(false);
    const paused = createBlockingFilter(['广告'], 'hide', { ...options, paused: true });
    expect(paused.hasHiddenRules).toBe(false);
    expect(paused.match({ text: '广告' })).toBeUndefined();
    expect(paused.hides({ tag: '二手' })).toBe(false);
});

it('validates local settings and ignores saved pause flags', () => {
    expect(parseFilterOptions('{')).toEqual(defaultFilterOptions);
    const tag = { id: 4, tag_name: '课程' };
    expect(
        parseFilterOptions(
            JSON.stringify({ hiddenTags: [null, {}, tag, tag], hideImageOnly: 'true', paused: true }),
        ),
    ).toEqual({
        ...defaultFilterOptions,
        hiddenTags: [tag],
    });
});
