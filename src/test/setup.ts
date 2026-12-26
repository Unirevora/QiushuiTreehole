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
    } as unknown as Storage;
}

/** Reads the descriptor without invoking Node's experimental accessor, which warns when unconfigured. */
function hasUsableStorage(target: object) {
    const descriptor = Object.getOwnPropertyDescriptor(target, 'localStorage');
    return Boolean(descriptor && 'value' in descriptor && descriptor.value?.getItem);
}

/**
 * jsdom has no layout, media or dialog engine. These stubs keep component tests
 * focused on behaviour instead of the browser APIs the interface relies on.
 */
if (typeof window !== 'undefined') {
    const { cleanup } = await import('@testing-library/react');
    // Vitest runs without globals, so Testing Library cannot register its own cleanup.
    afterEach(() => cleanup());

    // Node exposes an experimental `localStorage` global that shadows jsdom's and stays undefined.
    if (!hasUsableStorage(globalThis) || !hasUsableStorage(window)) {
        const storage = createMemoryStorage();
        for (const target of [globalThis, window]) {
            if (hasUsableStorage(target)) continue;
            try {
                Object.defineProperty(target, 'localStorage', { configurable: true, value: storage });
            } catch {
                // Keep the existing binding when the environment refuses to replace it.
            }
        }
        afterEach(() => storage.clear());
    }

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

    // `:modal` is a real browser pseudo-class; jsdom's selector engine may reject it.
    const querySelector = Document.prototype.querySelector;
    Document.prototype.querySelector = function patchedQuerySelector(selectors: string) {
        try {
            return querySelector.call(this, selectors);
        } catch {
            return querySelector.call(this, selectors.replaceAll(':modal', ''));
        }
    };
}
