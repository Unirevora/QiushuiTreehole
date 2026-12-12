import type { CSSProperties } from 'react';

// This key predates the namespaced preferences and is also read by older installations.
const storageKey = 'qiushui-background-effects';

export const backgroundEffectLimits = { controlBlur: 40, backgroundBlur: 32, transparency: 100 } as const;
export type BackgroundEffects = Record<keyof typeof backgroundEffectLimits, number>;
export const defaultBackgroundEffects: BackgroundEffects = {
    controlBlur: 22,
    backgroundBlur: 10,
    transparency: 37,
};

function readEffect(key: keyof BackgroundEffects, value: unknown) {
    return typeof value === 'number' && Number.isFinite(value)
        ? Math.min(backgroundEffectLimits[key], Math.max(0, Math.round(value)))
        : defaultBackgroundEffects[key];
}

export function readBackgroundEffects(): BackgroundEffects {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        return {
            controlBlur: readEffect('controlBlur', stored?.controlBlur),
            backgroundBlur: readEffect('backgroundBlur', stored?.backgroundBlur ?? stored?.blur),
            transparency: readEffect('transparency', stored?.transparency),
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
    return {
        '--background-opacity': 1 - effects.transparency / 100,
        '--background-blur': `${effects.backgroundBlur}px`,
        '--control-blur': `${effects.controlBlur}px`,
    } as CSSProperties;
}
