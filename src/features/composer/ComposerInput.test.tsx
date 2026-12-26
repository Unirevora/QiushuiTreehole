// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ComposerInput } from './ComposerInput';
import { READING_LAYOUT_CHANGE } from '../../lib/typography';

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it('ignores sheet scaling and defers width-driven height changes until the next frame', () => {
    vi.useFakeTimers();
    let notify!: (width: number) => void;
    vi.stubGlobal(
        'ResizeObserver',
        class {
            constructor(callback: ResizeObserverCallback) {
                notify = (width) => callback([{ contentRect: { width } } as ResizeObserverEntry], this);
            }
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );

    const { getByRole, unmount } = render(<ComposerInput value="回复" onChange={vi.fn()} />);
    const input = getByRole('textbox');
    input.style.maxHeight = '172px';
    const measure = vi.fn(() => 84);
    Object.defineProperty(input, 'scrollHeight', { get: measure });
    notify(327.25);
    vi.advanceTimersToNextFrame();
    measure.mockClear();

    // The sheet's entrance transform changes visual bounds without changing line wrapping.
    vi.spyOn(input, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 315, 32));
    notify(327.25);
    vi.advanceTimersToNextFrame();
    expect(measure).not.toHaveBeenCalled();

    notify(350);
    notify(400);
    expect(measure).not.toHaveBeenCalled();
    vi.advanceTimersToNextFrame();
    expect(measure).toHaveBeenCalledTimes(1);
    expect(input.style.height).toBe('84px');

    measure.mockClear();
    window.dispatchEvent(new Event(READING_LAYOUT_CHANGE));
    window.dispatchEvent(new Event(READING_LAYOUT_CHANGE));
    vi.advanceTimersToNextFrame();
    expect(measure).toHaveBeenCalledOnce();
    notify(500);
    unmount();
    window.dispatchEvent(new Event(READING_LAYOUT_CHANGE));
    vi.advanceTimersToNextFrame();
    expect(measure).toHaveBeenCalledTimes(1);
});
