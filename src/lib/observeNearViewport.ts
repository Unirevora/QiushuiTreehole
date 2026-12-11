/** All near-viewport subscriptions use the document viewport. Different margins need separate observers. */
const pools = new Map<string, { observer: IntersectionObserver; targets: Map<Element, Set<() => void>> }>();

export function observeNearViewport(element: Element, rootMargin: string, notify: () => void) {
    let pool = pools.get(rootMargin);
    if (!pool) {
        const targets = new Map<Element, Set<() => void>>();
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) targets.get(entry.target)?.forEach((listener) => listener());
                }
            },
            { rootMargin },
        );
        pool = { observer, targets };
        pools.set(rootMargin, pool);
    }
    const { observer, targets } = pool;
    let listeners = targets.get(element);
    if (!listeners) {
        listeners = new Set();
        targets.set(element, listeners);
        observer.observe(element);
    }
    // Each hook consumes only its first intersection; releasing twice (on unmount) is harmless.
    const release = () => {
        if (!listeners.delete(once)) return;
        if (!listeners.size) {
            targets.delete(element);
            observer.unobserve(element);
        }
        if (!targets.size) {
            observer.disconnect();
            pools.delete(rootMargin);
        }
    };
    const once = () => {
        release();
        notify();
    };
    listeners.add(once);
    return release;
}
