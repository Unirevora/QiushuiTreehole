import { useEffect, useState, type RefObject } from 'react';

/** Stays false until the anchor approaches the viewport, so offscreen media is not downloaded. */
export function useNearViewport(ref: RefObject<Element | null>, rootMargin = '600px 0px') {
    const [near, setNear] = useState(false);

    useEffect(() => {
        if (near) return;
        const element = ref.current;
        if (!element || typeof IntersectionObserver === 'undefined') {
            setNear(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return;
                setNear(true);
                observer.disconnect();
            },
            { rootMargin },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [near, ref, rootMargin]);

    return near;
}
