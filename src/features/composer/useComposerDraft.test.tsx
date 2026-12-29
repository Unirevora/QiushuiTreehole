// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readComposerDraft } from '../../lib/draftStore';
import type { PostingIdentity } from '../../types';
import { useComposerDraft } from './useComposerDraft';

const identities: PostingIdentity[] = [{ id: 4762, exclusive_id: 'Arthals', audit_status: 'approved' }];

describe('useComposerDraft', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers();
        vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => 'blob:' + (file as File).name);
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('restores a saved draft and keeps storage in sync', () => {
        const first = renderHook(() => useComposerDraft(identities, { persist: true }));
        act(() => first.result.current.setText('写到一半'));
        act(() => first.result.current.setExclusiveId(4762));
        act(() => first.result.current.setIdentityTypes([2, 1]));
        first.unmount();

        const second = renderHook(() => useComposerDraft(identities, { persist: true }));
        expect(second.result.current.text).toBe('写到一半');
        expect(second.result.current.exclusiveId).toBe(4762);
        expect(second.result.current.identityTypes).toEqual([1, 2]);
    });

    it('writes the draft after a short delay and clears it on reset', () => {
        const { result } = renderHook(() => useComposerDraft(identities, { persist: true }));
        act(() => result.current.setText('草稿'));
        vi.advanceTimersByTime(299);
        expect(localStorage.getItem('qiushui-treehole-composer-draft')).toBeNull();

        vi.advanceTimersByTime(1);
        expect(readComposerDraft().text).toBe('草稿');

        act(() => result.current.resetDraft());
        expect(result.current.text).toBe('');
        expect(localStorage.getItem('qiushui-treehole-composer-draft')).toBeNull();
    });

    it('keeps edits made during a submission while releasing only the submitted image', () => {
        const { result } = renderHook(() => useComposerDraft(identities, { persist: true }));
        act(() => {
            result.current.setText('已发送');
            result.current.setImage(new File(['a'], 'a.png'));
        });
        const submitted = result.current;
        act(() => {
            result.current.setText('下一帖');
            result.current.setExclusiveId(4762);
        });
        vi.advanceTimersByTime(300);
        act(() => submitted.resetDraft());
        expect(result.current.image).toBeUndefined();
        expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:a.png');
        expect(result.current.text).toBe('下一帖');
        expect(result.current.exclusiveId).toBe(4762);
        expect(readComposerDraft()).toMatchObject({ text: '下一帖', exclusiveId: 4762 });
    });

    it('does not drop a replacement attachment or new identity labels in a reply', () => {
        const { result } = renderHook(() => useComposerDraft(identities));
        const replacement = new File(['b'], 'b.png');
        act(() => {
            result.current.setText('已发送');
            result.current.setImage(new File(['a'], 'a.png'));
        });
        const submitted = result.current;
        act(() => {
            result.current.setImage(replacement);
            result.current.setIdentityTypes([1, 2]);
        });
        act(() => submitted.resetDraft());
        expect(result.current.text).toBe('');
        expect(result.current.image).toBe(replacement);
        expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:a.png');
        expect(result.current.identityTypes).toEqual([1, 2]);
    });

    it('drops a restored identity that no longer exists', () => {
        localStorage.setItem(
            'qiushui-treehole-composer-draft',
            JSON.stringify({ text: '草稿', exclusiveId: 999, identityTypes: [] }),
        );
        const { result } = renderHook(() => useComposerDraft(identities, { persist: true }));

        expect(result.current.exclusiveId).toBeUndefined();
        expect(result.current.text).toBe('草稿');
    });

    it('keeps comment drafts out of storage', () => {
        const { result } = renderHook(() => useComposerDraft(identities));
        act(() => result.current.setText('回复草稿'));

        expect(localStorage.getItem('qiushui-treehole-composer-draft')).toBeNull();
    });
});
