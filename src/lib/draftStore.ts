import { readPreference, removePreference, writePreference } from './preferences';

export interface ComposerDraft {
    text: string;
    exclusiveId?: number;
    identityTypes: number[];
}

export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Matches the composer's `maxLength`, so a restored draft never exceeds what can be published. */
const MAX_DRAFT_TEXT = 5000;
const MAX_IDENTITY_TYPES = 8;

export const emptyComposerDraft: ComposerDraft = { text: '', identityTypes: [] };

function defaultStorage(): DraftStorage | undefined {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
}

function normalizeIdentityTypes(value: unknown): number[] {
    if (!Array.isArray(value)) return [];
    const seen = new Set<number>();
    for (const item of value) {
        const id = Number(item);
        if (Number.isSafeInteger(id) && id > 0) seen.add(id);
        if (seen.size >= MAX_IDENTITY_TYPES) break;
    }
    return [...seen].sort((left, right) => left - right);
}

export function parseComposerDraft(raw: string | null | undefined): ComposerDraft {
    if (!raw) return { ...emptyComposerDraft };
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return { ...emptyComposerDraft };
    }
    if (!parsed || typeof parsed !== 'object') return { ...emptyComposerDraft };
    const { text, exclusiveId, identityTypes } = parsed as Partial<ComposerDraft>;
    const id = Number(exclusiveId);
    return {
        text: typeof text === 'string' ? text.slice(0, MAX_DRAFT_TEXT) : '',
        exclusiveId: Number.isSafeInteger(id) && id > 0 ? id : undefined,
        identityTypes: normalizeIdentityTypes(identityTypes),
    };
}

export function isEmptyComposerDraft(draft: ComposerDraft) {
    return !draft.text && draft.exclusiveId === undefined && !draft.identityTypes.length;
}

export function readComposerDraft(storage: DraftStorage | undefined = defaultStorage()): ComposerDraft {
    if (!storage) return { ...emptyComposerDraft };
    return parseComposerDraft(readPreference('composer-draft', storage));
}

export function writeComposerDraft(
    draft: ComposerDraft,
    storage: DraftStorage | undefined = defaultStorage(),
) {
    if (!storage) return;
    if (isEmptyComposerDraft(draft)) {
        clearComposerDraft(storage);
        return;
    }
    writePreference('composer-draft', JSON.stringify(draft), storage);
}

export function clearComposerDraft(storage: DraftStorage | undefined = defaultStorage()) {
    if (storage) removePreference('composer-draft', storage);
}
