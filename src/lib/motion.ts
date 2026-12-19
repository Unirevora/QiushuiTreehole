export function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function scrollBehavior(reduced: ScrollBehavior = 'instant'): ScrollBehavior {
    return prefersReducedMotion() ? reduced : 'smooth';
}

/** Web Animations uses milliseconds. Read the same timing tokens as the CSS sheet transitions. */
export function sheetTiming(sheet: HTMLElement, kind: 'resize' | 'navigate') {
    const style = getComputedStyle(sheet);
    const time = style.getPropertyValue(`--motion-sheet-${kind}-duration`).trim();
    return {
        duration: (Number.parseFloat(time) || 0) * (time.endsWith('ms') ? 1 : 1000),
        easing: style.getPropertyValue('--motion-sheet-ease').trim() || 'ease',
    };
}
