/** Keep an open list inside its scrollport, including while a settings window resizes. */
export function observeDropdownPlacement(anchor: HTMLElement, panel: HTMLElement) {
    const boundary = anchor.closest('.settings-content, dialog, .feed-viewport');
    const preferAbove = Boolean(anchor.closest('.comment-composer'));
    const position = () => {
        const bounds = anchor.getBoundingClientRect();
        const edge = boundary?.getBoundingClientRect();
        const below = Math.min(edge?.bottom ?? Infinity, window.innerHeight) - bounds.bottom - 16;
        const above = bounds.top - Math.max(edge?.top ?? 0, 0) - 16;
        const flip = above > below && (preferAbove || below < 160);
        panel.toggleAttribute('data-above', flip);
        panel.style.maxHeight = `${Math.max(72, Math.min(288, flip ? above : below))}px`;
        const right = Math.min(edge?.right ?? Infinity, window.innerWidth) - 12;
        panel.style.marginLeft = `${Math.min(0, right - bounds.left - panel.offsetWidth)}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(boundary ?? document.documentElement);
    boundary?.addEventListener('scroll', position, { passive: true });
    window.addEventListener('resize', position);
    return () => {
        observer.disconnect();
        boundary?.removeEventListener('scroll', position);
        window.removeEventListener('resize', position);
    };
}
