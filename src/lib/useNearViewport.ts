import { useEffect, useState, type RefObject } from 'react';
import { observeNearViewport } from './observeNearViewport';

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
        return observeNearViewport(element, rootMargin, () => setNear(true));
    }, [near, ref, rootMargin]);

    return near;
}
