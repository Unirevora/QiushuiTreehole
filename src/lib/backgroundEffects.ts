import type { CSSProperties } from 'react';

// This key predates the namespaced preferences and is also read by older installations.
const storageKey = 'qiushui-background-effects';

export const backgroundEffectLimits = {
    controlBlur: 40,
    controlFade: 100,
    backgroundBlur: 32,
    transparency: 100,
} as const;
type SliderEffect = keyof typeof backgroundEffectLimits;
export type BackgroundEffects = Record<SliderEffect, number> & {
    animations: boolean;
    snowfall: boolean;
};
export const defaultBackgroundEffects: BackgroundEffects = {
    controlBlur: 22,
    controlFade: 86,
    backgroundBlur: 10,
    transparency: 37,
    animations: true,
    snowfall: false,
};

function readEffect(key: SliderEffect, value: unknown) {
    return typeof value === 'number' && Number.isFinite(value)
        ? Math.min(backgroundEffectLimits[key], Math.max(0, Math.round(value)))
        : defaultBackgroundEffects[key];
}

export function readBackgroundEffects(): BackgroundEffects {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        return {
            controlBlur: readEffect('controlBlur', stored?.controlBlur),
            controlFade: readEffect('controlFade', stored?.controlFade),
            backgroundBlur: readEffect('backgroundBlur', stored?.backgroundBlur ?? stored?.blur),
            transparency: readEffect('transparency', stored?.transparency),
            animations:
                typeof stored?.animations === 'boolean'
                    ? stored.animations
                    : defaultBackgroundEffects.animations,
            snowfall:
                typeof stored?.snowfall === 'boolean' ? stored.snowfall : defaultBackgroundEffects.snowfall,
        };
    } catch {
        return defaultBackgroundEffects;
    }
}

export function writeBackgroundEffects(effects: BackgroundEffects) {
    localStorage.setItem(storageKey, JSON.stringify(effects));
}

/** Shared by the live background and the settings preview. */
export function backgroundStyle(effects: BackgroundEffects): CSSProperties {
    // Keep each surface's original tint at the default, with clear and solid endpoints.
    const base = defaultBackgroundEffects.controlFade;
    const fade = effects.controlFade;
    return {
        '--background-opacity': 1 - effects.transparency / 100,
        '--background-blur': `${effects.backgroundBlur}px`,
        '--control-blur': `${effects.controlBlur}px`,
        '--control-blend':
            fade <= base
                ? `transparent ${(100 * (base - fade)) / base}%`
                : `var(--surface-raised) ${(100 * (fade - base)) / (100 - base)}%`,
    } as CSSProperties;
}
