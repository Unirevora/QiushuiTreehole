// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { PostingIdentity } from '../../types';
import { useComposerDraft } from './useComposerDraft';

const identities: PostingIdentity[] = [{ id: 4762, exclusive_id: 'Arthals', audit_status: 'approved' }];

describe('useComposerDraft', () => {
    beforeEach(() => localStorage.clear());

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

    it('writes the draft after a short delay and clears it on reset', async () => {
        const { result } = renderHook(() => useComposerDraft(identities, { persist: true }));
        act(() => result.current.setText('草稿'));
        expect(localStorage.getItem('qiushui-treehole-composer-draft')).toBeNull();

        await waitFor(() =>
            expect(localStorage.getItem('qiushui-treehole-composer-draft')).toContain('草稿'),
        );

        act(() => result.current.resetDraft());
        expect(result.current.text).toBe('');
        expect(localStorage.getItem('qiushui-treehole-composer-draft')).toBeNull();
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
