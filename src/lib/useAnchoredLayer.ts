import { useLayoutEffect, useState, type RefObject } from 'react';

type Anchor = { left: number; top: number; width: number };

/**
 * Measures a trigger so a fixed-position layer can open next to it. A fixed layer escapes
 * the scrolling ancestor that would otherwise clip it.
 */
export function useAnchoredLayer(triggerRef: RefObject<HTMLElement | null>, active: boolean) {
    const [anchor, setAnchor] = useState<Anchor>();

    useLayoutEffect(() => {
        if (!active) {
            setAnchor(undefined);
            return;
        }
        const update = () => {
            const rect = triggerRef.current?.getBoundingClientRect();
            if (rect) setAnchor({ left: rect.left, top: rect.top, width: rect.width });
        };
        update();
        window.addEventListener('resize', update);
        window.addEventListener('scroll', update, true);
        return () => {
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', update, true);
        };
    }, [active, triggerRef]);

    return anchor;
}
