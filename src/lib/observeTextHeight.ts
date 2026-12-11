type HeightListener = (height: number, lineHeight: number) => void;
const listeners = new WeakMap<Element, HeightListener>();
let observer: ResizeObserver | undefined;

/** Measure a resize batch before publishing it. Listeners may write CSS and invalidate computed styles. */
export function observeTextHeight(element: Element, listener: HeightListener) {
    observer ??= new ResizeObserver((entries) => {
        const measured: { publish: HeightListener; height: number; lineHeight: number }[] = [];
        for (const { target, contentRect } of entries) {
            const publish = listeners.get(target);
            if (publish)
                measured.push({
                    publish,
                    height: contentRect.height,
                    lineHeight: Number.parseFloat(getComputedStyle(target).lineHeight),
                });
        }
        for (const { publish, height, lineHeight } of measured) publish(height, lineHeight);
    });
    const active = observer;
    listeners.set(element, listener);
    active.observe(element);
    return () => {
        listeners.delete(element);
        active.unobserve(element);
    };
}
