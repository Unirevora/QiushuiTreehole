// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { holeCache } from '../api';
import { createBlockingFilter } from '../lib/blockingWords';
import type { Hole } from '../types';
import { useDiscussionNavigation } from './useDiscussionNavigation';

vi.mock('../api', () => ({ holeCache: { load: vi.fn() } }));

const source: Hole = { pid: 1, type: 'text', text: '来源', timestamp: 1, reply: 0, is_follow: 0, likenum: 0 };
const target = { ...source, pid: 2, text: '广告' };
const hide = createBlockingFilter(['广告'], 'hide');

function navigate(holes: Hole[]) {
    const setToast = vi.fn();
    const hook = renderHook((blocking) => useDiscussionNavigation({ holes, blocking, setToast }), {
        initialProps: createBlockingFilter([], 'collapse'),
    });
    return { ...hook, setToast };
}

it('keeps the source when a reference is hidden and rechecks the latest rules after a slow response', async () => {
    const { result, rerender, setToast } = navigate([source]);
    let finish!: (post: Hole) => void;
    vi.mocked(holeCache.load).mockReturnValueOnce(
        new Promise((resolve) => {
            finish = resolve;
        }),
    );
    let pending!: Promise<void>;
    act(() => {
        pending = result.current.openHoleDetails(target.pid, source);
    });
    rerender(hide);
    await act(async () => {
        finish(target);
        await pending;
    });
    expect(result.current.detailStack).toEqual([source]);
    expect(result.current.detailLoadingPid).toBeNull();
    expect(setToast).toHaveBeenCalledWith('这条树洞已被屏蔽');
});

it('does not allow a late notification to replace a newly opened discussion', async () => {
    const { result } = navigate([source]);
    let finish!: (post: Hole) => void;
    vi.mocked(holeCache.load).mockReturnValueOnce(
        new Promise((resolve) => {
            finish = resolve;
        }),
    );
    let pending!: Promise<void>;
    act(() => {
        pending = result.current.openHoleDetails(target.pid);
    });
    act(() => result.current.openComments(source));
    await act(async () => {
        finish(target);
        await pending;
    });
    expect(result.current.currentDetailHole).toBeNull();
    expect(result.current.selectedHole).toBe(source);
});

it('checks hidden posts even when they can be opened directly from the feed', async () => {
    const { result, rerender } = navigate([target]);
    rerender(hide);
    await act(() => result.current.openHoleDetails(target.pid));
    expect(result.current.currentDetailHole).toBeNull();
});
