// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useSearchHints } from './useSearchHints';

const narrow = Object.assign(new EventTarget(), { matches: false });

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => narrow);
    narrow.matches = false;
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
});

function setup() {
    const input = document.body.appendChild(document.createElement('input'));
    const ref = { current: input };
    const { unmount } = renderHook(() => useSearchHints(ref));
    return { input, unmount };
}

it('rotates without repeating, adapts to narrow screens and preserves search text', () => {
    const { input, unmount } = setup();
    const first = input.placeholder;
    expect(first).toBeTruthy();
    vi.advanceTimersByTime(15000);
    expect(input.placeholder).not.toBe(first);
    narrow.matches = true;
    narrow.dispatchEvent(new Event('change'));
    const short = input.placeholder;
    expect(short.length).toBeLessThanOrEqual(4);
    input.value = '#39403877';
    vi.advanceTimersByTime(30000);
    expect(input.value).toBe('#39403877');
    expect(input.placeholder).toBe(short);
    unmount();
});

it('stops the timer during focus, in a hidden tab and after unmount', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const start = vi.spyOn(window, 'setInterval');
    const stop = vi.spyOn(window, 'clearInterval');
    const rotations = () => start.mock.results.filter((_, i) => start.mock.calls[i][1] === 15000);
    const { input, unmount } = setup();
    expect(rotations()).toHaveLength(1);
    input.focus();
    expect(stop).toHaveBeenCalledWith(rotations()[0].value);
    expect(rotations()).toHaveLength(1);
    input.blur();
    expect(rotations()).toHaveLength(2);
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(stop).toHaveBeenCalledWith(rotations()[1].value);
    expect(rotations()).toHaveLength(2);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rotations()).toHaveLength(3);
    unmount();
    expect(stop).toHaveBeenCalledWith(rotations()[2].value);
});
