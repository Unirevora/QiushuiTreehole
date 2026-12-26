// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { loadCustomBackgroundUrl, saveCustomBackgroundBlob } from './backgroundStore';

const key = 'qiushui-custom-background';
const previous = 'data:image/jpeg;base64,YQ==';

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

test('keeps the last background if both storage backends reject a replacement or removal', async () => {
    vi.stubGlobal('indexedDB', undefined);
    localStorage.setItem(key, previous);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
        throw new Error('Quota exceeded');
    });
    await expect(saveCustomBackgroundBlob(new Blob(['b'], { type: 'image/jpeg' }))).rejects.toThrow();
    expect(await loadCustomBackgroundUrl()).toBe(previous);
    await expect(saveCustomBackgroundBlob(null)).rejects.toThrow();
    expect(await loadCustomBackgroundUrl()).toBe(previous);
});

test('a fallback image or removal supersedes stale database content when IndexedDB recovers', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const image = new Blob(['b'], { type: 'image/jpeg' });
    expect(await saveCustomBackgroundBlob(image)).toBe('data:image/jpeg;base64,Yg==');
    expect(await loadCustomBackgroundUrl()).toBe('data:image/jpeg;base64,Yg==');
    await saveCustomBackgroundBlob(null);
    expect(await loadCustomBackgroundUrl()).toBeNull();

    const remove = vi.fn();
    const tx = { objectStore: () => ({ delete: remove }), oncomplete: () => {} };
    const database = { transaction: () => tx, close: vi.fn() };
    vi.stubGlobal('indexedDB', {
        open: () => {
            const request = { result: database, onsuccess: () => {} };
            queueMicrotask(() => {
                request.onsuccess();
                queueMicrotask(() => tx.oncomplete());
            });
            return request;
        },
    });
    expect(await loadCustomBackgroundUrl()).toBeNull();
    expect(remove).toHaveBeenCalledWith('custom-background');
    expect(localStorage.getItem(key)).toBeNull();
    expect(database.close).toHaveBeenCalledOnce();
});
