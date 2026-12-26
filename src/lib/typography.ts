import { readPreference } from './preferences';

export const READING_LAYOUT_CHANGE = 'qiushui-treehole:reading-layout';

export const readingFonts = {
    'source-han': '思源黑体',
    browser: '浏览器默认',
    sans: '系统黑体',
    serif: '系统宋体',
} as const;

export const readingSize = { min: 14, default: 16, max: 22 } as const;
export const lineSpacing = { min: 1.4, default: 1.72, max: 2.2, step: 0.01 } as const;
export const letterSpacing = { min: 0, default: 0, max: 0.12, step: 0.01 } as const;
export type Typography = {
    font: keyof typeof readingFonts;
    size: number;
    weight: 'regular' | 'medium' | 'semibold';
    lineHeight: number;
    tracking: number;
    width: 'compact' | 'standard' | 'wide';
};

export const defaultTypography: Typography = {
    font: 'source-han',
    size: readingSize.default,
    weight: 'regular',
    lineHeight: lineSpacing.default,
    tracking: letterSpacing.default,
    width: 'standard',
};

function fromRange(value: unknown, range: { min: number; max: number; default: number }) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < range.min || value > range.max) {
        return range.default;
    }
    return Math.round(value * 100) / 100;
}

export function readTypography(): Typography {
    try {
        const stored = JSON.parse(readPreference('typography') ?? 'null');
        if (!stored || typeof stored !== 'object') return defaultTypography;
        return {
            font:
                typeof stored.font === 'string' && Object.hasOwn(readingFonts, stored.font)
                    ? stored.font
                    : defaultTypography.font,
            size: Number.isInteger(stored.size) ? fromRange(stored.size, readingSize) : readingSize.default,
            weight:
                stored.weight === 'medium' || stored.weight === 'semibold'
                    ? stored.weight
                    : defaultTypography.weight,
            width:
                stored.width === 'wide' || stored.width === 'compact'
                    ? stored.width
                    : defaultTypography.width,
            lineHeight: fromRange(stored.lineHeight, lineSpacing),
            tracking: fromRange(stored.tracking, letterSpacing),
        };
    } catch {
        return defaultTypography;
    }
}

export function readingWeight({ font, weight }: Typography) {
    // The bundled variable font starts at 500. System fonts can use their normal 400 face.
    const weights =
        font === 'source-han'
            ? { regular: 500, medium: 550, semibold: 600 }
            : { regular: 400, medium: 500, semibold: 600 };
    return weights[weight];
}
