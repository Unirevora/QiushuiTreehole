import type { BackgroundEffects } from './backgroundEffects';
import { useMediaQuery } from './useMediaQuery';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

/** Resolve saved settings and the dialog draft in exactly the same way. */
export function useMotionSettings({ animations, snowfall, snowDensity }: BackgroundEffects) {
    const systemReducedMotion = useMediaQuery(reducedMotionQuery);
    const reducedMotion = systemReducedMotion || !animations;
    return { systemReducedMotion, reducedMotion, snowing: snowfall && snowDensity > 0 && !reducedMotion };
}

export function prefersReducedMotion() {
    return (
        document.documentElement.hasAttribute('data-reduced-motion') ||
        window.matchMedia(reducedMotionQuery).matches
    );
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
