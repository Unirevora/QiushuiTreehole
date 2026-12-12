// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const STORAGE_KEY = 'qiushui-treehole-commented:demo';

/** The module keeps its account key and pid set in module scope, so each case reloads it. */
async function loadModule() {
    vi.resetModules();
    return import('./commentParticipation');
}

describe('comment participation', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.doUnmock('../api/demo');
        vi.doUnmock('../api/transport');
    });

    it('refreshes other mounted holes after an account switch, outside the snapshot read', async () => {
        let uid = 'first';
        vi.doMock('../api/demo', () => ({ isDemo: false }));
        vi.doMock('../api/transport', () => ({ readCookie: () => uid }));
        const { hasCommented, recordCommentParticipation, subscribeToCommentParticipation } =
            await loadModule();
        recordCommentParticipation(1);
        const notify = vi.fn(() => hasCommented(1));
        const unmounted = vi.fn();
        subscribeToCommentParticipation(1, notify);
        const remove = subscribeToCommentParticipation(1, unmounted);

        uid = 'second';
        expect(hasCommented(2)).toBe(false);
        expect(notify).not.toHaveBeenCalled();
        remove();
        await Promise.resolve();
        expect(notify).toHaveReturnedWith(false);
        expect(unmounted).not.toHaveBeenCalled();
    });

    it('records a hole once and notifies subscribers only for new holes', async () => {
        const { hasCommented, recordCommentParticipation, subscribeToCommentParticipation } =
            await loadModule();
        const listener = vi.fn();
        const unsubscribe = subscribeToCommentParticipation(39403877, listener);
        const other = vi.fn();
        subscribeToCommentParticipation(39403318, other);

        expect(hasCommented(39403877)).toBe(false);
        recordCommentParticipation(39403877);
        expect(hasCommented(39403877)).toBe(true);
        expect(listener).toHaveBeenCalledTimes(1);
        expect(other).not.toHaveBeenCalled();

        recordCommentParticipation(39403877);
        expect(listener).toHaveBeenCalledTimes(1);

        unsubscribe();
        recordCommentParticipation(39403318);
        expect(other).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('persists participation and restores it for the next session', async () => {
        const first = await loadModule();
        first.recordCommentParticipation(39403877);
        expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual([39403877]);

        const second = await loadModule();
        expect(second.hasCommented(39403877)).toBe(true);
        expect(second.hasCommented(39403318)).toBe(false);
    });

    it('drops stored values that are not safe positive pids', async () => {
        localStorage.setItem(STORAGE_KEY, '{"not":"an array"}');
        expect((await loadModule()).hasCommented(1)).toBe(false);

        localStorage.setItem(STORAGE_KEY, '[39403877, "x", -2, 3.5, 0]');
        const { hasCommented } = await loadModule();
        expect(hasCommented(39403877)).toBe(true);
        expect(hasCommented(-2)).toBe(false);
        expect(hasCommented(3.5)).toBe(false);
        expect(hasCommented(0)).toBe(false);
    });

    it('keeps tracking participation when storage rejects the write', async () => {
        const { hasCommented, recordCommentParticipation } = await loadModule();
        const setItem = vi.spyOn(globalThis.localStorage, 'setItem').mockImplementation(() => {
            throw new Error('quota exceeded');
        });

        expect(() => recordCommentParticipation(39403877)).not.toThrow();
        expect(hasCommented(39403877)).toBe(true);
        setItem.mockRestore();
    });

    it('reads an empty set when storage cannot be parsed', async () => {
        localStorage.setItem(STORAGE_KEY, 'not json');
        const { hasCommented, recordCommentParticipation } = await loadModule();
        expect(hasCommented(1)).toBe(false);
        expect(() => recordCommentParticipation(1)).not.toThrow();
    });
});
