import { type RefObject, useLayoutEffect, useRef } from 'react';

/** The portal follows the anchor, but its size and mobile clearances come from the layout. */
export function positionTagSubmenu(anchor: HTMLElement, panel: HTMLElement, placement: 'left' | 'right') {
    let frame = 0;
    const place = () => {
        frame = 0;
        const rect = anchor.getBoundingClientRect();
        const style = getComputedStyle(panel);
        const pixels = (name: string) => Number.parseFloat(style.getPropertyValue(name)) || 0;
        const gap = pixels('--space-2');
        const topBar = pixels('--mobile-topbar-height');
        const nav = document.querySelector('.mobile-nav')?.getBoundingClientRect();
        const bottom = nav?.height ? nav.top : window.innerHeight;
        const width = panel.offsetWidth;
        const height = panel.offsetHeight;
        const side = placement === 'right' ? rect.right + gap : rect.left - width - gap;
        const top = topBar ? rect.bottom + pixels('--space-1') : rect.top;
        const left = topBar ? pixels('--space-4') : side;
        panel.style.top = `${Math.max(topBar + gap, Math.min(top, bottom - height - gap))}px`;
        panel.style.left = `${Math.max(gap, Math.min(left, window.innerWidth - width - gap))}px`;
    };
    const schedule = (event: Event) => {
        if (frame || (event.target instanceof Element && !event.target.contains(anchor))) return;
        frame = window.requestAnimationFrame(place);
    };
    place();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
        window.removeEventListener('resize', schedule);
        window.removeEventListener('scroll', schedule, true);
        window.cancelAnimationFrame(frame);
    };
}

export function useTagPickerPlacement(triggerRef: RefObject<HTMLElement | null>, open: boolean) {
    const popoverRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const trigger = triggerRef.current;
        const popover = popoverRef.current;
        if (!open || !trigger || !popover) return;

        const masthead = trigger.closest('.composer-layer, .feed-masthead');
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
            const status = parseFloat(styles.getPropertyValue('--status-bar-height')) || 0;
            const top = Math.max(viewportTop + status, masthead?.getBoundingClientRect().top ?? viewportTop);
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
        masthead?.addEventListener('scroll', fitPopover);
        window.addEventListener('scroll', fitPopover);
        viewport?.addEventListener('resize', fitPopover);
        viewport?.addEventListener('scroll', fitPopover);
        return () => {
            observer.disconnect();
            masthead?.removeEventListener('scroll', fitPopover);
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
