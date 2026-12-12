import { expect, test } from 'vitest';
import {
    normalizeThemeColor,
    themeColorFromHsv,
    themeColorHsv,
    themeColorPalette,
    themeContrast,
} from './themeColor';

test('only accepts complete hexadecimal accent colors', () => {
    expect(normalizeThemeColor('#AbC123')).toBe('#abc123');
    for (const value of [null, '', '#123', '#12345678', 'var(--accent)', '#GGGGGG']) {
        expect(normalizeThemeColor(value)).toBeNull();
    }
});

test('the contrast search preserves the exact rounded colors used for existing preferences', () => {
    expect(themeColorPalette('#a47c34')).toEqual({
        light: '#7d5e28',
        dark: '#c5ab7d',
        action: '#8b692c',
        darkAction: '#8b692c',
    });
    expect(themeColorPalette('#426489')).toEqual({
        light: '#426489',
        dark: '#9fb0c3',
        action: '#426489',
        darkAction: '#4f6f91',
    });
});

test('extreme accent colors stay readable in both themes and on primary buttons', () => {
    for (const color of ['#000000', '#ffffff', '#ffff00', '#0000ff', '#00ff77', '#b02020']) {
        const palette = themeColorPalette(color);
        expect(themeContrast(palette.light, '#e9dfd5')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.dark, '#4b4038')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.action, '#fffaf5')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.darkAction, '#fffaf5')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.darkAction, '#26201d')).toBeGreaterThanOrEqual(3);
    }
});

test('the color picker preserves exact hex colors when moving between color representations', () => {
    for (const color of [
        '#000000',
        '#ffffff',
        '#808080',
        '#ff0000',
        '#00ff00',
        '#0000ff',
        '#426589',
        '#a43125',
    ]) {
        expect(themeColorFromHsv(...themeColorHsv(color))).toBe(color);
    }
});
