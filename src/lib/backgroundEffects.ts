import type { CSSProperties } from 'react';
import { readPreference } from './preferences';

export const backgroundEffectLimits = {
    controlBlur: 40,
    // Historical storage key. Higher values have always made the surface more opaque.
    controlFade: 100,
    backgroundBlur: 32,
    transparency: 100,
    positionX: 100,
    positionY: 100,
    snowDensity: 100,
} as const;
type SliderEffect = keyof typeof backgroundEffectLimits;
export type BackgroundEffects = Record<SliderEffect, number> & {
    animations: boolean;
    snowfall: boolean;
};
export const defaultBackgroundEffects: BackgroundEffects = {
    controlBlur: 22,
    controlFade: 86,
    backgroundBlur: import.meta.env.MODE === 'android' ? 0 : 10,
    transparency: 37,
    positionX: 50,
    positionY: 50,
    animations: true,
    snowfall: false,
    snowDensity: 50,
};

export const glassPresets = [
    { name: '轻盈', controlBlur: 16, controlFade: 68 },
    {
        name: '均衡',
        controlBlur: defaultBackgroundEffects.controlBlur,
        controlFade: defaultBackgroundEffects.controlFade,
    },
    { name: '清晰', controlBlur: 6, controlFade: 96 },
] as const;

const effectKeys = Object.keys(defaultBackgroundEffects) as (keyof BackgroundEffects)[];

export function effectsChanged(previous: BackgroundEffects, next: BackgroundEffects) {
    return effectKeys.some((key) => previous[key] !== next[key]);
}

function readEffect(key: SliderEffect, value: unknown) {
    return typeof value === 'number' && Number.isFinite(value)
        ? Math.min(backgroundEffectLimits[key], Math.max(0, Math.round(value)))
        : defaultBackgroundEffects[key];
}

export function readBackgroundEffects(): BackgroundEffects {
    try {
        const stored = JSON.parse(readPreference('background-effects') ?? 'null');
        return {
            controlBlur: readEffect('controlBlur', stored?.controlBlur),
            controlFade: readEffect('controlFade', stored?.controlFade),
            backgroundBlur: readEffect('backgroundBlur', stored?.backgroundBlur ?? stored?.blur),
            transparency: readEffect('transparency', stored?.transparency),
            positionX: readEffect('positionX', stored?.positionX),
            positionY: readEffect('positionY', stored?.positionY),
            snowDensity: readEffect('snowDensity', stored?.snowDensity),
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

/** Shared by the live background and the settings preview. */
export function backgroundStyle(effects: BackgroundEffects): CSSProperties {
    // Keep each surface's original tint at the default, with clear and solid endpoints.
    const base = defaultBackgroundEffects.controlFade;
    const fade = effects.controlFade;
    return {
        '--background-opacity': 1 - effects.transparency / 100,
        '--background-position': `${effects.positionX}% ${effects.positionY}%`,
        '--background-blur': `${effects.backgroundBlur}px`,
        '--control-blur': `${effects.controlBlur}px`,
        '--control-blend':
            fade <= base
                ? `transparent ${(100 * (base - fade)) / base}%`
                : `var(--surface-raised) ${(100 * (fade - base)) / (100 - base)}%`,
    } as CSSProperties;
}
