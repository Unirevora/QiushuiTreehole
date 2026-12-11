import { type RefObject, useLayoutEffect, useRef } from 'react';

export function useTagPickerPlacement(triggerRef: RefObject<HTMLElement | null>, open: boolean) {
    const popoverRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const trigger = triggerRef.current;
        const popover = popoverRef.current;
        if (!open || !trigger || !popover) return;

        const masthead = trigger.closest('.feed-masthead');
        const column = trigger.closest('main');
        const viewport = window.visualViewport;
        const preferredHeight = popover.offsetHeight;
        const styles = getComputedStyle(popover);
        const triggerGap = Number.parseFloat(styles.getPropertyValue('--tag-picker-gap')) || 0;
        const edgeGutter = Number.parseFloat(styles.getPropertyValue('--space-2')) || 0;
        const clearance = triggerGap + edgeGutter;

        const fitPopover = () => {
            const anchor = trigger.getBoundingClientRect();
            const viewportTop = viewport?.offsetTop ?? 0;
            const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
            const top = Math.max(viewportTop, masthead?.getBoundingClientRect().top ?? viewportTop);
            const bottom = Math.min(viewportBottom, column?.getBoundingClientRect().bottom ?? viewportBottom);
            const above = anchor.top - top;
            const below = bottom - anchor.bottom;
            const opensAbove = below < preferredHeight + clearance && above > below;

            popover.toggleAttribute('data-above', opensAbove);
            popover.style.maxHeight = `${Math.max(0, (opensAbove ? above : below) - clearance)}px`;
        };

        fitPopover();
        const observer = new ResizeObserver(fitPopover);
        if (masthead) observer.observe(masthead);
        if (column) observer.observe(column);
        window.addEventListener('resize', fitPopover);
        window.addEventListener('scroll', fitPopover);
        viewport?.addEventListener('resize', fitPopover);
        viewport?.addEventListener('scroll', fitPopover);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', fitPopover);
            window.removeEventListener('scroll', fitPopover);
            viewport?.removeEventListener('resize', fitPopover);
            viewport?.removeEventListener('scroll', fitPopover);
            popover.removeAttribute('data-above');
            popover.style.removeProperty('max-height');
        };
    }, [open, triggerRef]);

    return popoverRef;
}
