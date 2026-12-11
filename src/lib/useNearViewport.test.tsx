// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useNearViewport } from './useNearViewport';

type ObserverCallback = (entries: Pick<IntersectionObserverEntry, 'isIntersecting' | 'target'>[]) => void;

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
        act(() => observers[0].callback([{ target: ref.current, isIntersecting: false }]));
        expect(result.current).toBe(false);

        act(() => observers[0].callback([{ target: ref.current, isIntersecting: true }]));
        expect(result.current).toBe(true);
        expect(observers[0].disconnected).toBe(true);
    });

    it('loads immediately when the browser has no observer', () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const ref = { current: document.createElement('div') };
        const { result } = renderHook(() => useNearViewport(ref));

        expect(result.current).toBe(true);
    });
    it('shares observers by margin, routing and releasing only the intersecting anchors', () => {
        const observers = mockIntersectionObserver();
        const a = { current: document.createElement('div') };
        const b = { current: document.createElement('div') };
        const first = renderHook(() => useNearViewport(a));
        const sibling = renderHook(() => useNearViewport(a));
        const other = renderHook(() => useNearViewport(b));
        const distinct = renderHook(() => useNearViewport(b, '10px'));
        expect(observers).toHaveLength(2);
        sibling.unmount();
        act(() => observers[0].callback([{ target: a.current, isIntersecting: true }]));
        expect(first.result.current).toBe(true);
        expect(other.result.current).toBe(false);
        expect(distinct.result.current).toBe(false);
        expect(observers[0].disconnected).toBe(false);
        other.unmount();
        expect(observers[0].disconnected).toBe(true);
        distinct.unmount();
        expect(observers[1].disconnected).toBe(true);
    });
});
