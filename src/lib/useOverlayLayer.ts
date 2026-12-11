import { useEffect, useRef, type RefObject } from 'react';
import { useFocusTrap } from './focusTrap';

/** Marks `<body>` while a layer is open, so the page behind it stops scrolling. */
export function useBodyClass(className: string, active: boolean) {
    useEffect(() => {
        if (!active) return;
        document.body.classList.add(className);
        return () => document.body.classList.remove(className);
    }, [active, className]);
}

/**
 * Shared behaviour for the overlays that are not native `<dialog>` elements: lock the page
 * behind them, keep focus inside, and close on Escape without stealing the key from a
 * native modal dialog stacked on top.
 */
export function useOverlayLayer(
    layerRef: RefObject<HTMLElement | null>,
    { open, onClose, bodyClass }: { open: boolean; onClose: () => void; bodyClass: string },
) {
    const closeRef = useRef(onClose);
    closeRef.current = onClose;

    useFocusTrap(layerRef, open);
    useBodyClass(bodyClass, open);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            if (document.querySelector('dialog:modal')) return;
            closeRef.current();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);
}
