// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useNearViewport } from './useNearViewport';

type ObserverCallback = (entries: IntersectionObserverEntry[]) => void;

function mockIntersectionObserver() {
    const observers: { callback: ObserverCallback; disconnected: boolean }[] = [];
    class FakeIntersectionObserver {
        callback: ObserverCallback;
        disconnected = false;
        constructor(callback: ObserverCallback) {
            this.callback = callback;
            observers.push(this);
        }
        observe() {}
        unobserve() {}
        takeRecords() {
            return [];
        }
        disconnect() {
            this.disconnected = true;
        }
    }
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    return observers;
}

describe('useNearViewport', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('waits until the anchor enters the viewport', () => {
        const observers = mockIntersectionObserver();
        const ref = { current: document.createElement('div') };
        const { result } = renderHook(() => useNearViewport(ref));

        expect(result.current).toBe(false);
        act(() => observers[0].callback([{ isIntersecting: false } as IntersectionObserverEntry]));
        expect(result.current).toBe(false);

        act(() => observers[0].callback([{ isIntersecting: true } as IntersectionObserverEntry]));
        expect(result.current).toBe(true);
        expect(observers[0].disconnected).toBe(true);
    });

    it('loads immediately when the browser has no observer', () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const ref = { current: document.createElement('div') };
        const { result } = renderHook(() => useNearViewport(ref));

        expect(result.current).toBe(true);
    });
});
