// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ComposerInput } from './ComposerInput';
import { READING_LAYOUT_CHANGE } from '../../lib/typography';

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it('avoids resetting a single-line or overflowing input but still grows and shrinks across wraps', () => {
    const field = (value: string) => <ComposerInput value={value} onChange={vi.fn()} />;
    const { getByRole, rerender } = render(field(''));
    const input = getByRole('textbox');
    input.style.minHeight = '36px';
    input.style.maxHeight = '180px';
    input.style.height = '36px';
    const measure = vi.fn(() => 36);
    let content = 36;
    Object.defineProperty(input, 'offsetHeight', { get: measure });
    Object.defineProperty(input, 'scrollHeight', { get: () => content });
    rerender(field('短文'));
    expect(measure).toHaveBeenCalledTimes(1);
    content = 68;
    rerender(field('第一行\n第二行'));
    expect(input.style.height).toBe('68px');
    measure.mockReturnValue(68);
    content = 216;
    rerender(field('多行长文'));
    expect(input.style.height).toBe('180px');
    measure.mockClear().mockReturnValue(180);
    rerender(field('多行长文继续输入'));
    expect(measure).toHaveBeenCalledTimes(1);
    content = 36;
    rerender(field('短'));
    expect(input.style.height).toBe('36px');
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
