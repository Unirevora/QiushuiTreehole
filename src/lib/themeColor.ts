type Rgb = [number, number, number];

export const themeColorPresets = [
    { name: '北大红', color: '#a43125' },
    { name: '未名蓝', color: '#426489' },
    { name: '燕园绿', color: '#487052' },
    { name: '秋水青', color: '#397777' },
    { name: '博雅紫', color: '#735584' },
    { name: '银杏金', color: '#a47c34' },
] as const;

export function normalizeThemeColor(value: string | null) {
    return value && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

export interface ThemeColors {
    light: string | null;
    dark: string | null;
    separate: boolean;
}

export function sharedThemeColor(seed: string | null = null): ThemeColors {
    return { light: seed, dark: seed, separate: false };
}

/** Continue writing the legacy single hex value until the user opts into independent colors. */
export function parseThemeColors(raw: string | null): ThemeColors {
    if (!raw?.startsWith('{')) return sharedThemeColor(normalizeThemeColor(raw));
    try {
        const pair = JSON.parse(raw);
        return {
            light: normalizeThemeColor(typeof pair.light === 'string' ? pair.light : null),
            dark: normalizeThemeColor(typeof pair.dark === 'string' ? pair.dark : null),
            separate: true,
        };
    } catch {
        return sharedThemeColor();
    }
}

export function serializeThemeColors(colors: ThemeColors) {
    return colors.separate
        ? JSON.stringify({ light: colors.light, dark: colors.dark })
        : (colors.light ?? '');
}

export function recentThemeColors(raw: string | null, additions: (string | null)[] = []) {
    let history: unknown;
    try {
        history = JSON.parse(raw ?? '[]');
    } catch {
        history = [];
    }
    const colors = new Set<string>();
    for (const seed of [...additions, ...(Array.isArray(history) ? history : [])]) {
        const color = typeof seed === 'string' ? normalizeThemeColor(seed) : null;
        if (color && !themeColorPresets.some((preset) => preset.color === color)) colors.add(color);
        if (colors.size === 6) break;
    }
    return [...colors];
}

function themeColorChannels(hex: string): Rgb {
    const color = Number.parseInt(hex.slice(1), 16);
    return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
}

function themeColorHex(rgb: readonly number[]) {
    return '#' + rgb.map((value) => value.toString(16).padStart(2, '0')).join('');
}

export function themeColorHsv(hex: string): [hue: number, saturation: number, value: number] {
    const [r, g, b] = themeColorChannels(hex).map((channel) => channel / 255);
    const value = Math.max(r, g, b);
    const chroma = value - Math.min(r, g, b);
    if (!chroma) return [0, 0, value];
    const sector = value === r ? (g - b) / chroma : value === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
    return [(sector * 60 + 360) % 360, chroma / value, value];
}

export function themeColorFromHsv(hue: number, saturation: number, value: number) {
    const channel = (offset: number) => {
        const sector = (offset + hue / 60) % 6;
        return Math.round(255 * (value - value * saturation * Math.max(0, Math.min(sector, 4 - sector, 1))));
    };
    return themeColorHex([channel(5), channel(3), channel(1)]);
}

// All inputs are 8-bit sRGB, including the rounded steps of the contrast search.
const linearChannels = Array.from({ length: 256 }, (_, value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
});

function luminance(r: number, g: number, b: number) {
    return 0.2126 * linearChannels[r] + 0.7152 * linearChannels[g] + 0.0722 * linearChannels[b];
}

function contrast(a: number, b: number) {
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function hexLuminance(hex: string) {
    return luminance(...themeColorChannels(hex));
}

export function themeContrast(first: string, second: string) {
    return contrast(hexLuminance(first), hexLuminance(second));
}

const lightSurface = hexLuminance('#e9dfd5');
const darkSurface = hexLuminance('#4b4038');
const lightButtonText = hexLuminance('#fffaf5');
const darkButtonSurface = hexLuminance('#26201d');

function readableColor(seed: string, background: number, endpoint: number, minimum: number) {
    const [r, g, b] = themeColorChannels(seed);
    if (contrast(luminance(r, g, b), background) >= minimum) return seed;
    const mix = (channel: number, percent: number) =>
        Math.round(channel + ((endpoint - channel) * percent) / 100);
    let low = 1;
    let high = 100;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        const level = luminance(mix(r, middle), mix(g, middle), mix(b, middle));
        if (contrast(level, background) >= minimum) high = middle;
        else low = middle + 1;
    }
    return themeColorHex([mix(r, low), mix(g, low), mix(b, low)]);
}

export function themeColorPalette(seed: string) {
    const action = readableColor(seed, lightButtonText, 0, 4.75);
    return {
        light: readableColor(seed, lightSurface, 0, 4.5),
        dark: readableColor(seed, darkSurface, 255, 4.5),
        action,
        darkAction: readableColor(action, darkButtonSurface, 255, 3),
    };
}
