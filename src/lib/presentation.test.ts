import { expect, test } from 'vitest';
import type { TreeholeComment } from '../types';
import { THREAD_OWNER, anonymousName, authorColor, commentAuthorKey, commentIdentity } from './presentation';

const reply = { cid: 1, pid: 42, timestamp: 0, text: '评论' } satisfies TreeholeComment;

test('uses the same owner identity when a post repeats the nickname and a reply supplies a tag', () => {
    const name = '湖畔拾叶';
    const item = { ...reply, name, exclusive_id_info: { exclusive_id: name } };
    const postName = anonymousName(item, name, THREAD_OWNER);
    const comment = commentIdentity({ ...item, name_tag: THREAD_OWNER }, true);
    expect(postName).toBe(THREAD_OWNER);
    expect(authorColor(postName)).toBe(authorColor(comment.anonymous));
    expect(anonymousName({ ...item, name_tag: 'Alice' }, name, THREAD_OWNER)).toBe('Alice');
});

test('includes all owner replies in one author group without changing other authors', () => {
    expect(commentAuthorKey({ ...reply, name_tag: 'Alice', is_lz: 1 })).toBe('洞主');
    expect(commentAuthorKey({ ...reply, name: '昵称', name_tag: '洞主' })).toBe('洞主');
    expect(commentAuthorKey({ ...reply, name: '洞主' })).toBe('洞主');
    expect(commentAuthorKey({ ...reply, name_tag: 'Alice', is_lz: 0 })).toBe('Alice');
});
