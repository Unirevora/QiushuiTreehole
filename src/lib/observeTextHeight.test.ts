// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { observeTextHeight } from './observeTextHeight';

afterEach(() => vi.unstubAllGlobals());
it('reads all current line heights before any style-writing listener runs, excluding released nodes', () => {
    let deliver!: ResizeObserverCallback;
    const observer = { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
    vi.stubGlobal(
        'ResizeObserver',
        class {
            constructor(cb: ResizeObserverCallback) {
                deliver = cb;
                return observer;
            }
        },
    );
    const trace: string[] = [];
    vi.stubGlobal('getComputedStyle', (el: Element) => {
        trace.push('read ' + el.id);
        return { lineHeight: '23.5px' };
    });
    const nodes = ['a', 'b', 'c'].map((id) => {
        const el = document.createElement('div');
        el.id = id;
        return el;
    });
    const stops = nodes.map((el) =>
        observeTextHeight(el, (height, lineHeight) =>
            trace.push('write ' + el.id + ':' + height + '/' + lineHeight),
        ),
    );
    stops[1]();
    deliver(
        nodes.map((target) => ({
            target,
            contentRect: new DOMRectReadOnly(0, 0, 10, 71),
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
        })),
        observer,
    );
    expect(trace).toEqual(['read a', 'read c', 'write a:71/23.5', 'write c:71/23.5']);
    stops[0]();
    stops[2]();
});
