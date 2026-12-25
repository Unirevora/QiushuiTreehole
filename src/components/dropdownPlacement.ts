/** Keep an open list aligned with its trigger and within the available space. */
export function observeDropdownPlacement(anchor: HTMLElement, panel: HTMLElement) {
    const boundary = anchor.closest('.settings-content, dialog, .feed-viewport');
    // Let form menus clear the scrollport and footer without leaving the dialog's focus scope.
    const floating = boundary?.matches('.settings-content') && typeof panel.showPopover === 'function';
    if (floating) {
        panel.popover = 'manual';
        panel.showPopover();
    }
    const preferAbove = Boolean(anchor.closest('.comment-composer'));
    const position = () => {
        const bounds = anchor.getBoundingClientRect();
        const edge = floating ? undefined : boundary?.getBoundingClientRect();
        const below = Math.min(edge?.bottom ?? Infinity, window.innerHeight) - bounds.bottom - 16;
        const above = bounds.top - Math.max(edge?.top ?? 0, 0) - 16;
        const flip = above > below && (preferAbove || below < 160);
        panel.toggleAttribute('data-above', flip);
        panel.style.maxHeight = `${Math.max(72, Math.min(288, flip ? above : below))}px`;
        if (floating) {
            panel.style.width = `${bounds.width}px`;
            panel.style.left = `${bounds.left}px`;
            panel.style.top = flip ? 'auto' : `${bounds.bottom + 6}px`;
            panel.style.bottom = flip ? `${window.innerHeight - bounds.top + 6}px` : 'auto';
            return;
        }
        const right = Math.min(edge?.right ?? Infinity, window.innerWidth) - 12;
        panel.style.marginLeft = `${Math.min(0, right - bounds.left - panel.offsetWidth)}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(boundary ?? document.documentElement);
    const dialog = floating ? anchor.closest('dialog') : null;
    // A dialog's opening scale changes the trigger bounds without resizing its layout box.
    dialog?.addEventListener('animationend', position);
    boundary?.addEventListener('scroll', position, { passive: true });
    window.addEventListener('resize', position);
    return () => {
        if (floating && panel.isConnected) panel.hidePopover();
        observer.disconnect();
        dialog?.removeEventListener('animationend', position);
        boundary?.removeEventListener('scroll', position);
        window.removeEventListener('resize', position);
    };
}
