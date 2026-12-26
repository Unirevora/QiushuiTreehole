import { describe, expect, it, vi } from 'vitest';
import {
    clearComposerDraft,
    parseComposerDraft,
    readComposerDraft,
    writeComposerDraft,
    type DraftStorage,
} from './draftStore';

function createStorage(initial: Record<string, string> = {}) {
    const entries = new Map(Object.entries(initial));
    const storage: DraftStorage & { entries: Map<string, string> } = {
        entries,
        getItem: (key) => entries.get(key) ?? null,
        setItem: (key, value) => {
            entries.set(key, value);
        },
        removeItem: (key) => {
            entries.delete(key);
        },
    };
    return storage;
}

describe('composer draft storage', () => {
    it('restores text and identity from a saved draft', () => {
        const storage = createStorage();
        writeComposerDraft({ text: '写到一半', exclusiveId: 4762, identityTypes: [3, 1] }, storage);

        expect(readComposerDraft(storage)).toEqual({
            text: '写到一半',
            exclusiveId: 4762,
            identityTypes: [1, 3],
        });
    });

    it('drops malformed or unsafe values', () => {
        expect(parseComposerDraft('not json')).toEqual({ text: '', identityTypes: [] });
        expect(parseComposerDraft('null')).toEqual({ text: '', identityTypes: [] });
        expect(parseComposerDraft(JSON.stringify({ text: 42, exclusiveId: -1 }))).toEqual({
            text: '',
            identityTypes: [],
        });
        expect(
            parseComposerDraft(
                JSON.stringify({ text: 'x'.repeat(6000), exclusiveId: '12', identityTypes: [2, 2, 'a'] }),
            ),
        ).toEqual({ text: 'x'.repeat(5000), exclusiveId: 12, identityTypes: [2] });
    });

    it('removes the stored draft once it becomes empty', () => {
        const storage = createStorage();
        writeComposerDraft({ text: '草稿', identityTypes: [] }, storage);
        expect(storage.entries.has('qiushui-treehole-composer-draft')).toBe(true);

        writeComposerDraft({ text: '', identityTypes: [] }, storage);
        expect(storage.entries.has('qiushui-treehole-composer-draft')).toBe(false);
    });

    it('never restores a legacy draft after publishing or clearing a draft', () => {
        const key = 'treehole-art-composer-draft';
        const legacy = JSON.stringify({ text: '旧草稿' });
        const storage = createStorage({ [key]: legacy });
        expect(readComposerDraft(storage).text).toBe('旧草稿');
        writeComposerDraft({ text: '更新的草稿', identityTypes: [] }, storage);
        clearComposerDraft(storage);
        expect(readComposerDraft(storage).text).toBe('');
        expect(storage.getItem(key)).toBe(legacy);
    });

    it('does not break typing, unmounting or a successful post when storage throws', () => {
        const fail = () => {
            throw new Error('Storage disabled');
        };
        const blocked = { getItem: fail, setItem: fail, removeItem: fail };
        expect(readComposerDraft(blocked)).toEqual({ text: '', identityTypes: [] });
        expect(() => writeComposerDraft({ text: '草稿', identityTypes: [] }, blocked)).not.toThrow();
        expect(() => clearComposerDraft(blocked)).not.toThrow();
    });

    it('reads an empty draft when storage is unavailable', () => {
        vi.stubGlobal('localStorage', undefined);
        try {
            expect(readComposerDraft()).toEqual({ text: '', identityTypes: [] });
            expect(() => writeComposerDraft({ text: '草稿', identityTypes: [] })).not.toThrow();
            expect(() => clearComposerDraft()).not.toThrow();
        } finally {
            vi.unstubAllGlobals();
        }
    });
});
