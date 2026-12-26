import { describe, expect, it } from 'vitest';
import { createBlockingFilter } from '../../lib/blockingWords';
import { parseQuery } from '../../search';
import type { Hole } from '../../types';
import { createFeedFilter, mergeFeedItems } from './feedItemsData';

function post(pid: number, text = '', timestamp = pid): Hole {
    return { pid, text, timestamp, type: 'text', likenum: 0, reply: 0, is_follow: 0 };
}

describe('mergeFeedItems', () => {
    it('keeps local changes, takes the last duplicate within a batch and preserves ties', () => {
        const liked = { ...post(5), is_praise: 1 as const };
        const current = [liked, post(2)];
        const replacement = post(4, 'second branch');
        const tied = post(6, '', 5);
        const next = mergeFeedItems(current, [post(1), post(5), post(4), tied, replacement]);
        expect(next).toEqual([liked, tied, replacement, post(2), post(1)]);
        expect(next[0]).toBe(liked);
        expect(current).toEqual([liked, post(2)]);
    });

    it('reuses the list for duplicate-only pages and sorts new pages before appending', () => {
        const current = mergeFeedItems([], [post(3), post(4)]);
        expect(mergeFeedItems(current, [post(4), post(3)])).toBe(current);
        expect(mergeFeedItems(current, [])).toBe(current);
        expect(mergeFeedItems(current, [post(1), post(2)]).map((item) => item.pid)).toEqual([4, 3, 2, 1]);
    });
});

describe('createFeedFilter', () => {
    const posts = [post(1, 'AI'), post(2, 'ＢＯＯＫ'), post(3, '书')];

    it('keeps the server list intact for OR searches and collapsed blocking matches', () => {
        const filter = createFeedFilter(parseQuery('AI | 书'), createBlockingFilter(['书'], 'collapse'));
        expect(filter(posts)).toBe(posts);
    });

    it('combines normalized exclusions with hide mode and rechecks edited text', () => {
        const filter = createFeedFilter(parseQuery('-:book'), createBlockingFilter(['书'], 'hide'));
        const edited = post(4, '词典');
        expect(filter([...posts, edited])).toEqual([posts[0], edited]);
        edited.text = 'Book';
        expect(filter([...posts, edited])).toEqual([posts[0]]);
        expect(filter([post(4, '收录')])).toHaveLength(1);
    });

    it('does not reuse results across query or blocking changes', () => {
        const blocking = createBlockingFilter(['书'], 'hide');
        expect(createFeedFilter(parseQuery('-:ai'), blocking)(posts)).toEqual([posts[1]]);
        expect(createFeedFilter(parseQuery(''), blocking)(posts)).toEqual(posts.slice(0, 2));
        expect(createFeedFilter(parseQuery('-:ai'), createBlockingFilter([], 'hide'))(posts)).toEqual(
            posts.slice(1),
        );
    });

    it('returns fresh objects with equal text and checks shifted rows after an insertion', () => {
        const filter = createFeedFilter(parseQuery('-:book'), createBlockingFilter([], 'collapse'));
        filter(posts);
        const liked = { ...posts[0], is_praise: 1 as const };
        expect(filter([liked, ...posts.slice(1)])[0]).toBe(liked);
        expect(filter([posts[1], liked, posts[2]])).toEqual([liked, posts[2]]);
        expect(filter([])).toEqual([]);
        expect(filter(posts)).toEqual([posts[0], posts[2]]);
    });

    it('checks non-text rules again even when all exclusion slots are cached', () => {
        const blocking = createBlockingFilter([], 'collapse', {
            hiddenTags: [{ id: 5, tag_name: '同城' }],
            hideCompletedBounties: true,
            hideImageOnly: true,
        });
        const filter = createFeedFilter(parseQuery('-:book'), blocking);
        const plain = [post(1), post(2), post(3)];
        expect(filter(plain)).toEqual(plain);
        expect(
            filter([
                { ...plain[0], type: 'image' },
                { ...plain[1], label_info: { id: 5, tag_name: '同城' } },
                { ...plain[2], kind: 1, has_reward_good: 1 },
            ]),
        ).toEqual([]);
        expect(filter(plain)).toEqual(plain);
    });
});
