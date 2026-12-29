// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchPostingIdentities } from '../../api';
import type { PostingIdentity } from '../../types';
import { usePostingIdentities } from './usePostingIdentities';

vi.mock('../../api', () => ({ fetchPostingIdentities: vi.fn() }));

const request = vi.mocked(fetchPostingIdentities);
const identities = [
    { id: 1, exclusive_id: '燕园' },
    { id: 2, exclusive_id: '未名' },
];

afterEach(() => {
    request.mockReset();
});

it('replaces a pending request and ignores its late response without refetching on selection', async () => {
    let finish!: (items: PostingIdentity[]) => void;
    request
        .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
        .mockResolvedValueOnce(identities);
    const { result, rerender } = renderHook(usePostingIdentities);
    const signal = request.mock.calls[0][0];
    await act(async () => result.current.refreshPostingIdentities());
    expect(signal?.aborted).toBe(true);
    expect(result.current.mineIdentity).toBe(identities[0]);
    act(() => result.current.selectMineIdentity(2));
    await act(async () => finish([]));
    rerender();
    expect(result.current.mineIdentity).toBe(identities[1]);
    expect(result.current.identitiesLoading).toBe(false);
    expect(request).toHaveBeenCalledTimes(2);
});

it('clears the error on retry and aborts the new request on unmount', async () => {
    request.mockRejectedValueOnce(new Error('离线')).mockReturnValueOnce(new Promise(() => {}));
    const { result, unmount } = renderHook(usePostingIdentities);
    await act(async () => {});
    expect(result.current.identitiesError).toBe('离线');
    act(() => result.current.refreshPostingIdentities());
    expect(result.current.identitiesLoading).toBe(true);
    expect(result.current.identitiesError).toBe('');
    unmount();
    expect(request.mock.calls[1][0]?.aborted).toBe(true);
});
