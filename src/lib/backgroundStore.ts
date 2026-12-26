const DB_NAME = 'qiushui-treehole-assets';
const STORE_NAME = 'assets';
const BACKGROUND_KEY = 'custom-background';
const LEGACY_STORAGE_KEY = 'qiushui-custom-background';
const LEGACY_DATA_URL_PATTERN = /^data:image\/(webp|jpeg);base64,/;
// A newer fallback must win over stale IndexedDB data, even when the user cleared the image.
const PENDING_PREFIX = 'pending:';

function openAssetDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'));
            return;
        }
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(STORE_NAME)) {
                request.result.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    });
}

async function readDbAsset(key: string): Promise<Blob | null> {
    const db = await openAssetDb();
    try {
        return await new Promise<Blob | null>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const req = tx.objectStore(STORE_NAME).get(key);
            req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
            req.onerror = () => reject(req.error ?? new Error('Failed to read background'));
            tx.onabort = () => reject(tx.error ?? new Error('Background read aborted'));
        });
    } finally {
        db.close();
    }
}

async function writeDbAsset(key: string, value: Blob | null): Promise<void> {
    const db = await openAssetDb();
    try {
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            if (value === null) store.delete(key);
            else store.put(value, key);
            tx.oncomplete = () => resolve();
            tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('Failed to write background'));
        });
    } finally {
        db.close();
    }
}

function dataUrlToBlob(dataUrl: string): Blob {
    const [header, encoded] = dataUrl.split(',', 2);
    const mimeMatch = header.match(/^data:([^;]+);base64$/);
    const mime = mimeMatch?.[1] ?? 'image/jpeg';
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
}

function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(reader.error ?? new Error('Failed to encode image'));
        reader.readAsDataURL(blob);
    });
}

function readFallback() {
    try {
        const stored = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (!stored) return;
        const pending = stored.startsWith(PENDING_PREFIX);
        const url = pending ? stored.slice(PENDING_PREFIX.length) : stored;
        if (LEGACY_DATA_URL_PATTERN.test(url) || (pending && !url)) return { pending, url, stored };
    } catch {
        // IndexedDB may still be available.
    }
}

function clearFallback(expected?: string) {
    try {
        if (expected === undefined || localStorage.getItem(LEGACY_STORAGE_KEY) === expected)
            localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
        // The IndexedDB write already succeeded.
    }
}

export async function loadCustomBackgroundUrl(): Promise<string | null> {
    const fallback = readFallback();
    try {
        if (typeof indexedDB === 'undefined') return fallback?.url || null;
        if (!fallback?.pending) {
            const storedBlob = await readDbAsset(BACKGROUND_KEY);
            if (storedBlob) return URL.createObjectURL(storedBlob);
            if (!fallback) return null;
        }
        const blob = fallback.url ? dataUrlToBlob(fallback.url) : null;
        await writeDbAsset(BACKGROUND_KEY, blob);
        clearFallback(fallback.stored);
        return blob ? URL.createObjectURL(blob) : null;
    } catch {
        return fallback?.url || null;
    }
}

export async function saveCustomBackgroundBlob(blob: Blob | null): Promise<string | null> {
    try {
        await writeDbAsset(BACKGROUND_KEY, blob);
    } catch {
        const dataUrl = blob ? await blobToDataUrl(blob) : '';
        localStorage.setItem(LEGACY_STORAGE_KEY, PENDING_PREFIX + dataUrl);
        return dataUrl || null;
    }
    clearFallback();
    return blob ? URL.createObjectURL(blob) : null;
}
