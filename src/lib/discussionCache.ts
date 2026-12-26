import type { PageResult, TreeholeComment } from '../types';
import { createTtlCache } from './ttlCache';

type Sort = 'asc' | 'desc';
type CommentPage = PageResult<TreeholeComment>;

export function createDiscussionCache(now = Date.now) {
    const pages = createTtlCache<string, CommentPage>(24, 30_000, now);
    const keyFor = (pid: number, sort: Sort) => `${pid}:${sort}`;

    return {
        read(pid: number, sort: Sort) {
            return pages.read(keyFor(pid, sort));
        },
        write(pid: number, sort: Sort, data: CommentPage) {
            pages.write(keyFor(pid, sort), data);
        },
        invalidate(pid: number) {
            pages.delete(keyFor(pid, 'asc'));
            pages.delete(keyFor(pid, 'desc'));
        },
    };
}

export type DiscussionCache = ReturnType<typeof createDiscussionCache>;
