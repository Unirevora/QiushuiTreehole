// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchComments } from '../../api';
import { writeClipboard } from '../../lib/clipboard';
import type { Hole, PageResult, TreeholeComment } from '../../types';
import { usePostClipboard } from './usePostClipboard';

vi.mock('../../api', () => ({ fetchComments: vi.fn() }));
vi.mock('../../lib/clipboard', () => ({ writeClipboard: vi.fn() }));

const post = { pid: 123, text: '正文', timestamp: 10, reply: 3 } as Hole;
function page(...ids: number[]): PageResult<TreeholeComment> {
    return {
        items: ids.map((cid) => ({ cid, pid: post.pid, timestamp: cid, text: `评论${cid}` })),
        total: 3,
        lastPage: 2,
    };
}

afterEach(() => vi.resetAllMocks());

describe('usePostClipboard', () => {
    it('copies overlapping pages once per comment in ascending order', async () => {
        vi.mocked(fetchComments).mockResolvedValueOnce(page(1, 2)).mockResolvedValueOnce(page(2, 3));
        const { result } = renderHook(() => usePostClipboard(vi.fn()));
        await result.current.copyHole(post, true);
        const [output] = vi.mocked(writeClipboard).mock.calls[0];
        expect(output.match(/评论\d/g)).toEqual(['评论1', '评论2', '评论3']);
    });

    it('does not overwrite a more recent PID copy when an old request finishes late', async () => {
        let deliver!: (value: PageResult<TreeholeComment>) => void;
        vi.mocked(fetchComments).mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    deliver = resolve;
                }),
        );
        const notice = vi.fn();
        const { result } = renderHook(() => usePostClipboard(notice));
        const stale = result.current.copyHole(post, true);
        await result.current.copyPid(456);
        expect(vi.mocked(fetchComments).mock.calls[0][3]?.aborted).toBe(true);
        deliver(page(1));
        await stale;
        expect(writeClipboard).toHaveBeenCalledExactlyOnceWith('456');
        expect(fetchComments).toHaveBeenCalledTimes(1);
        expect(notice).toHaveBeenLastCalledWith('已复制洞号 #456');
    });
});
