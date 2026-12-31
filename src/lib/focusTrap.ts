import { useLayoutEffect, type RefObject } from 'react';

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a modal layer and marks the rest of the page inert,
 * so Tab cannot reach controls hidden behind the scrim.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean) {
    useLayoutEffect(() => {
        if (!active) return;
        const container = containerRef.current;
        if (!container) return;

        const opener = document.activeElement;
        // The phone composer stays in the masthead to preserve its draft. Cover siblings
        // along the path to the app shell, leaving the host page outside this scope.
        const shell = container.closest('.app-shell');
        const siblings: HTMLElement[] = [];
        let child: HTMLElement = container;
        while (child.parentElement) {
            for (const node of child.parentElement.children) {
                if (node instanceof HTMLElement && node !== child) siblings.push(node);
            }
            child = child.parentElement;
            if (!shell || child === shell) break;
        }
        const previousInert = siblings.map((node) => node.inert);
        siblings.forEach((node) => {
            node.inert = true;
        });

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Tab' || document.querySelector('dialog:modal')) return;
            const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
                (node) => node.tabIndex >= 0 && node.offsetParent !== null && !node.closest('[inert]'),
            );
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const focused = document.activeElement;
            if (event.shiftKey && (focused === first || !container.contains(focused))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (focused === last || !container.contains(focused))) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown, true);

        return () => {
            document.removeEventListener('keydown', onKeyDown, true);
            siblings.forEach((node, index) => {
                node.inert = previousInert[index];
            });
            if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
        };
    }, [active, containerRef]);
}
