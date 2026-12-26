// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { fetchBlockingWords, updateBlockingWords } from '../api';
import { defaultFilterOptions } from '../lib/blockingWords';
import { useBlockingWords } from './useBlockingWords';

vi.mock('../api', () => ({
    fetchBlockingWords: vi.fn(async () => ['未名湖']),
    updateBlockingWords: vi.fn(),
}));

it('only syncs the word list when it changes, and allows a failed sync to be retried', async () => {
    const { result } = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(result.current.blocking.words).toEqual(['未名湖']));
    await act(async () => {
        await result.current.saveBlockingWords(['未名湖'], 'collapse');
        await result.current.saveBlockingWords(['未名湖'], 'hide');
    });
    expect(updateBlockingWords).not.toHaveBeenCalled();
    expect(result.current.blocking.mode).toBe('hide');

    vi.mocked(updateBlockingWords).mockRejectedValueOnce(new Error('offline'));
    await act(async () => {
        await expect(result.current.saveBlockingWords(['燕园'], 'hide')).rejects.toThrow('offline');
    });
    expect(result.current.blocking.words).toEqual(['未名湖']);
    expect(result.current.blockingWordsBusy).toBe(false);
    await act(async () => {
        await result.current.saveBlockingWords(['燕园'], 'hide');
    });
    expect(result.current.blocking.words).toEqual(['燕园']);
});

it('protects the account list during a failed read, allows retry and requires confirmation to clear', async () => {
    const update = vi.mocked(updateBlockingWords).mockReset();
    vi.mocked(fetchBlockingWords).mockRejectedValueOnce(new Error('offline'));
    const { result } = renderHook(() => useBlockingWords(vi.fn()));
    const pending = result.current.saveBlockingWords;
    await waitFor(() => expect(result.current.blockingStatus).toBe('failed'));
    expect(await pending(['新词'], 'collapse')).toBe(false);
    expect(await result.current.saveBlockingWords(['新词'], 'collapse')).toBe(false);
    await act(async () => {
        await result.current.saveBlockingWords([], 'hide', { ...defaultFilterOptions, hideImageOnly: true });
    });
    await act(async () => result.current.retryBlockingWords());
    expect(result.current.blocking.words).toEqual(['未名湖']);
    expect(result.current.blocking.hides({ type: 'image', text: '' })).toBe(true);
    expect(await result.current.saveBlockingWords([], 'hide')).toBe(false);
    expect(update).not.toHaveBeenCalled();
    await act(async () => {
        await result.current.saveBlockingWords([], 'hide', result.current.blocking.local, true);
    });
    expect(update).toHaveBeenCalledWith([]);
    expect(result.current.blocking.words).toEqual([]);
});

it('restores old word mode and new local rules on reload, with a session-only pause', async () => {
    const update = vi.mocked(updateBlockingWords).mockReset();
    localStorage.setItem('treehole-art-blocking-word-mode', 'hide');
    const { result, unmount } = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(result.current.blockingStatus).toBe('ready'));
    expect(result.current.blocking.mode).toBe('hide');
    await act(async () => {
        await result.current.saveBlockingWords(['未名湖'], 'hide', {
            ...defaultFilterOptions,
            paused: true,
            hideCompletedBounties: true,
        });
    });
    expect(result.current.blocking.hides({ text: '未名湖' })).toBe(false);
    expect(update).not.toHaveBeenCalled();
    unmount();
    const next = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(next.result.current.blockingStatus).toBe('ready'));
    expect(next.result.current.blocking.hides({ text: '未名湖' })).toBe(true);
    expect(next.result.current.blocking.hides({ kind: 1, has_reward_good: 1 })).toBe(true);
});

it('does not leave a changed mode or word list after a partial failure', async () => {
    const update = vi.mocked(updateBlockingWords).mockReset();
    const { result } = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(result.current.blocking.words).toEqual(['未名湖']));
    const save = () =>
        result.current.saveBlockingWords(['燕园'], 'hide', { ...defaultFilterOptions, hideImageOnly: true });
    const storage = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
        throw new Error('Storage disabled');
    });
    await act(async () => {
        await expect(save()).rejects.toThrow('Storage disabled');
    });
    storage.mockRestore();
    expect(update).not.toHaveBeenCalled();
    update.mockRejectedValueOnce(new Error('offline'));
    await act(async () => {
        await expect(save()).rejects.toThrow('offline');
    });
    expect(localStorage.getItem('qiushui-treehole-blocking-word-mode')).toBeNull();
    expect(localStorage.getItem('qiushui-treehole-content-filter')).toBeNull();
    expect(result.current.blocking.words).toEqual(['未名湖']);
    expect(result.current.blocking.mode).toBe('collapse');
    expect(result.current.blockingWordsBusy).toBe(false);
});

it('tracks accepted bounty IDs for this page only, including when the filter was initially off', async () => {
    const { result, unmount } = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(result.current.blockingStatus).toBe('ready'));
    act(() => result.current.blocking.recordCompletedBounty(42));
    const stale = { pid: 42, kind: 1, has_reward_good: 0 } as const;
    expect(result.current.blocking.hides(stale)).toBe(false);
    await act(async () => {
        await result.current.saveBlockingWords(['未名湖'], 'collapse', {
            ...defaultFilterOptions,
            hideCompletedBounties: true,
        });
    });
    expect(result.current.blocking.hides(stale)).toBe(true);
    expect(result.current.blocking.hides({ ...stale, pid: 43 })).toBe(false);
    unmount();
    const next = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(next.result.current.blockingStatus).toBe('ready'));
    expect(next.result.current.blocking.hides(stale)).toBe(false);
});
