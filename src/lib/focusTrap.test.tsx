// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { useRef, type ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFocusTrap } from './focusTrap';

function Layer({ active, children }: { active: boolean; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    useFocusTrap(ref, active);
    return active ? <div ref={ref}>{children}</div> : null;
}

function setup(active = true) {
    const host = document.createElement('div');
    document.body.append(host);
    const content = (active: boolean) => (
        <>
            <button type="button" id="outside">
                outside
            </button>
            <Layer active={active}>
                <button type="button" id="first">
                    first
                </button>
                <button type="button" id="middle">
                    middle
                </button>
                <button type="button" id="last">
                    last
                </button>
            </Layer>
        </>
    );
    const view = render(content(active), { container: host });
    return {
        ...view,
        setActive: (value: boolean) => view.rerender(content(value)),
        outside: host.querySelector<HTMLButtonElement>('#outside')!,
        first: host.querySelector<HTMLButtonElement>('#first')!,
        middle: host.querySelector<HTMLButtonElement>('#middle')!,
        last: host.querySelector<HTMLButtonElement>('#last')!,
    };
}

function press(key: 'Tab', shiftKey = false) {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    act(() => {
        document.dispatchEvent(event);
    });
    return event;
}

describe('useFocusTrap', () => {
    beforeEach(() => {
        // jsdom has no layout, so `offsetParent` is always null and nothing would look focusable.
        Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
            configurable: true,
            get(this: HTMLElement) {
                return this.parentElement;
            },
        });
        document.body.innerHTML = '';
    });

    it('marks the rest of the page inert and restores it on unmount', () => {
        const { outside, unmount } = setup();
        expect(outside.inert).toBe(true);
        unmount();
        expect(outside.inert).toBeFalsy();
    });

    it('leaves the page alone while inactive', () => {
        const { outside } = setup(false);
        expect(outside.inert).toBeFalsy();
    });

    it('restores keyboard focus once the background is interactive again', () => {
        const { outside, getByText, setActive } = setup(false);
        outside.focus();
        setActive(true);
        const first = getByText('first');
        first.focus();
        expect(document.activeElement).toBe(first);
        setActive(false);
        expect(outside.inert).toBeFalsy();
        expect(document.activeElement).toBe(outside);
    });

    it('wraps Tab from the last control back to the first', () => {
        const { first, last } = setup();
        last.focus();
        const event = press('Tab');
        expect(event.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(first);
    });

    it('wraps Shift+Tab from the first control back to the last', () => {
        const { first, last } = setup();
        first.focus();
        const event = press('Tab', true);
        expect(event.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(last);
    });

    it('leaves Tab alone between the edges', () => {
        const { middle } = setup();
        middle.focus();
        const event = press('Tab');
        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(middle);
    });

    it('pulls focus back inside when it has escaped the layer', () => {
        const { first, outside } = setup();
        outside.focus();
        press('Tab');
        expect(document.activeElement).toBe(first);
    });
});
