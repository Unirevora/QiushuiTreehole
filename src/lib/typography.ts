import { readPreference } from './preferences';

export const readingSize = { min: 14, default: 16, max: 20 } as const;

export type Typography = {
    font: 'source-han' | 'browser';
    size: number;
};

export const defaultTypography: Typography = { font: 'source-han', size: readingSize.default };

export function readTypography(): Typography {
    try {
        const saved = JSON.parse(readPreference('typography') ?? 'null');
        return {
            font: saved?.font === 'browser' ? 'browser' : 'source-han',
            size:
                Number.isInteger(saved?.size) &&
                saved.size >= readingSize.min &&
                saved.size <= readingSize.max
                    ? saved.size
                    : readingSize.default,
        };
    } catch {
        return defaultTypography;
    }
}
