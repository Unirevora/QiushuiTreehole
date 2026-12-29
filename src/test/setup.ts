import { afterEach, vi } from 'vitest';

function createMemoryStorage(): Storage {
    const entries = new Map<string, string>();
    return {
        get length() {
            return entries.size;
        },
        clear: () => entries.clear(),
        getItem: (key: string) => entries.get(key) ?? null,
        key: (index: number) => [...entries.keys()][index] ?? null,
        removeItem: (key: string) => {
            entries.delete(key);
        },
        setItem: (key: string, value: string) => {
            entries.set(key, String(value));
        },
    };
}

/**
 * jsdom has no layout, media or dialog engine. These stubs keep component tests
 * focused on behaviour instead of the browser APIs the interface relies on.
 */
if (typeof window !== 'undefined') {
    const { cleanup } = await import('@testing-library/react');
    // Both globals must see the same storage without invoking Node's experimental getter.
    const storage = createMemoryStorage();
    for (const target of new Set([globalThis, window])) {
        Object.defineProperty(target, 'localStorage', { configurable: true, value: storage });
    }
    afterEach(() => {
        // Unmounting can flush a draft, so clear storage last.
        try {
            cleanup();
        } finally {
            storage.clear();
        }
    });

    if (typeof window.matchMedia !== 'function') {
        window.matchMedia = ((query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            addListener: () => undefined,
            removeListener: () => undefined,
            dispatchEvent: () => false,
        })) as typeof window.matchMedia;
    }

    if (typeof window.ResizeObserver === 'undefined') {
        window.ResizeObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        } as unknown as typeof ResizeObserver;
    }

    if (typeof window.IntersectionObserver === 'undefined') {
        window.IntersectionObserver = class {
            readonly root = null;
            readonly rootMargin = '';
            readonly thresholds: number[] = [];
            observe() {}
            unobserve() {}
            disconnect() {}
            takeRecords() {
                return [];
            }
        } as unknown as typeof IntersectionObserver;
    }

    if (typeof URL.createObjectURL !== 'function') {
        URL.createObjectURL = vi.fn(() => 'blob:qiushui-test');
        URL.revokeObjectURL = vi.fn();
    }

    if (typeof window.requestAnimationFrame !== 'function') {
        window.requestAnimationFrame = ((callback: FrameRequestCallback) =>
            window.setTimeout(() => callback(Date.now()), 0)) as typeof window.requestAnimationFrame;
        window.cancelAnimationFrame = ((handle: number) =>
            window.clearTimeout(handle)) as typeof window.cancelAnimationFrame;
    }

    if (typeof Element.prototype.scrollIntoView !== 'function') {
        Element.prototype.scrollIntoView = () => undefined;
    }

    if (typeof Element.prototype.animate !== 'function') {
        Element.prototype.animate = (() => ({
            cancel: () => undefined,
            play: () => undefined,
            finish: () => undefined,
            playState: 'finished',
            currentTime: 0,
        })) as unknown as typeof Element.prototype.animate;
    }

    // jsdom refuses to scroll and logs a "not implemented" error for every call.
    window.scrollTo = vi.fn() as typeof window.scrollTo;

    if (typeof HTMLDialogElement !== 'undefined') {
        const prototype = HTMLDialogElement.prototype;
        if (typeof prototype.showModal !== 'function') {
            prototype.showModal = function showModal() {
                this.setAttribute('open', '');
            };
        }
        if (typeof prototype.close !== 'function') {
            prototype.close = function close() {
                this.removeAttribute('open');
                this.dispatchEvent(new Event('close'));
            };
        }
    }
}
