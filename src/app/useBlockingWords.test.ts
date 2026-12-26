// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { updateBlockingWords } from '../api';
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

it('does not leave a changed mode or word list after a partial failure', async () => {
    const update = vi.mocked(updateBlockingWords).mockReset();
    const { result } = renderHook(() => useBlockingWords(vi.fn()));
    await waitFor(() => expect(result.current.blocking.words).toEqual(['未名湖']));
    const save = () => result.current.saveBlockingWords(['燕园'], 'hide');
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
    expect(result.current.blocking.words).toEqual(['未名湖']);
    expect(result.current.blocking.mode).toBe('collapse');
    expect(result.current.blockingWordsBusy).toBe(false);
});
