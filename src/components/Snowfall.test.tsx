// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Snowfall } from './Snowfall';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

test('density changes reuse the animation and sprites, and a hidden canvas releases its frame', () => {
    const drawImage = vi.fn();
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        drawImage,
        createRadialGradient: () => ({ addColorStop() {} }),
        translate() {},
        rotate() {},
        scale() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        fillRect() {},
        clearRect() {},
        save() {},
        restore() {},
    } as unknown as CanvasRenderingContext2D);
    let resize!: (width: number, height: number) => void;
    const disconnect = vi.fn();
    vi.stubGlobal(
        'ResizeObserver',
        class {
            constructor(callback: (entries: { contentRect: { width: number; height: number } }[]) => void) {
                resize = (width, height) => callback([{ contentRect: { width, height } }]);
            }
            observe() {}
            disconnect = disconnect;
        },
    );
    let draw!: FrameRequestCallback;
    let frame = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        draw = callback;
        return ++frame;
    });
    const cancel = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const view = render(<Snowfall density={50} />);
    resize(1920, 1200);
    draw(50);
    expect(drawImage).toHaveBeenCalledTimes(240);
    drawImage.mockClear();
    view.rerender(<Snowfall density={25} />);
    draw(100);
    expect(drawImage).toHaveBeenCalledTimes(120);
    expect(context).toHaveBeenCalledTimes(5);
    const last = frame;
    resize(0, 0);
    expect(cancel).toHaveBeenCalledWith(last);
    expect(frame).toBe(last);
    resize(320, 240);
    view.unmount();
    expect(cancel).toHaveBeenLastCalledWith(frame);
    expect(disconnect).toHaveBeenCalledOnce();
});
