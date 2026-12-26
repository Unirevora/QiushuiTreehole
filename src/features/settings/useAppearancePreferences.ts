import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { readBackgroundEffects } from '../../lib/backgroundEffects';
import { loadCustomBackgroundUrl } from '../../lib/backgroundStore';
import { ensureBodyFont } from '../../lib/bodyFont';
import { useMotionSettings } from '../../lib/motion';
import { readPreference, tryWritePreference, writePreference } from '../../lib/preferences';
import {
    parseThemeColors,
    recentThemeColors,
    serializeThemeColors,
    themeColorPalette,
    type ThemeColors,
} from '../../lib/themeColor';
import { READING_LAYOUT_CHANGE, readTypography, readingWeight, type Typography } from '../../lib/typography';

function releaseBackground(url: string | null | undefined) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
}

export function useAppearancePreferences() {
    const [background, setBackground] = useState<string | null>(null);
    // Each mount owns its URL. A missing URL means loading, null means explicitly cleared.
    const backgroundOwner = useRef<{ url?: string | null } | null>(null);
    const [backgroundEffects, setBackgroundEffects] = useState(readBackgroundEffects);
    const { reducedMotion, snowing } = useMotionSettings(backgroundEffects);
    const [savedThemeColor, setThemeColor] = useState(() => parseThemeColors(readPreference('theme-color')));
    const [themePreview, setThemePreview] = useState<ThemeColors>();
    const themeColor = themePreview ?? savedThemeColor;
    const [savedTypography, setSavedTypography] = useState(readTypography);
    const [typographyPreview, setTypographyPreview] = useState<Typography | null>(null);
    const typography = typographyPreview ?? savedTypography;

    const applyBackground = useCallback((url: string | null) => {
        const owner = backgroundOwner.current;
        if (!owner) return releaseBackground(url);
        if (owner.url !== url) releaseBackground(owner.url);
        owner.url = url;
        setBackground(url);
    }, []);

    useEffect(() => {
        const owner: { url?: string | null } = {};
        backgroundOwner.current = owner;
        void loadCustomBackgroundUrl().then((url) => {
            if (backgroundOwner.current === owner && owner.url === undefined) applyBackground(url);
            else if (backgroundOwner.current?.url !== url) releaseBackground(url);
        });
        return () => {
            backgroundOwner.current = null;
            releaseBackground(owner.url);
        };
    }, [applyBackground]);

    useLayoutEffect(() => {
        const light = themeColor.light && themeColorPalette(themeColor.light);
        const dark = !themeColor.separate ? light : themeColor.dark && themeColorPalette(themeColor.dark);
        const variables = {
            ...(light && {
                '--custom-light-accent': light.light,
                '--custom-primary-action': light.action,
                '--custom-light-emblem-opacity': '0',
                '--custom-light-hover': 'color-mix(in srgb, var(--primary-action) 91%, black)',
                '--custom-light-pressed': 'color-mix(in srgb, var(--primary-action) 80%, black)',
            }),
            ...(dark && {
                '--custom-dark-accent': dark.dark,
                '--custom-dark-action': dark.darkAction,
                '--custom-dark-emblem-opacity': '0',
                '--custom-dark-hover': 'color-mix(in srgb, var(--primary-action) 91%, black)',
                '--custom-dark-pressed': 'color-mix(in srgb, var(--primary-action) 80%, black)',
            }),
        };
        const style = document.documentElement.style;
        for (const [name, value] of Object.entries(variables)) style.setProperty(name, value);
        return () => {
            for (const name of Object.keys(variables)) style.removeProperty(name);
        };
    }, [themeColor]);

    useLayoutEffect(() => {
        if (typography.font === 'source-han') ensureBodyFont();
        const root = document.documentElement;
        root.dataset.bodyFont = typography.font;
        root.dataset.feedWidth = typography.width;
        const variables = {
            '--reading-size': `${typography.size}px`,
            '--reading-weight': String(readingWeight(typography)),
            '--leading-body': String(typography.lineHeight),
            '--reading-tracking': `${typography.tracking}em`,
        };
        for (const [key, value] of Object.entries(variables)) root.style.setProperty(key, value);
        window.dispatchEvent(new Event(READING_LAYOUT_CHANGE));
        return () => {
            delete root.dataset.bodyFont;
            delete root.dataset.feedWidth;
            for (const key of Object.keys(variables)) root.style.removeProperty(key);
        };
    }, [typography]);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.style.setProperty('--control-blur', `${backgroundEffects.controlBlur}px`);
        root.toggleAttribute('data-reduced-motion', reducedMotion);
        return () => {
            root.style.removeProperty('--control-blur');
            root.removeAttribute('data-reduced-motion');
        };
    }, [backgroundEffects.controlBlur, reducedMotion]);

    const saveTypography = useCallback((next: Typography) => {
        writePreference('typography', JSON.stringify(next));
        setSavedTypography(next);
    }, []);

    const changeThemeColor = useCallback(
        (color: ThemeColors) => {
            const serialized = serializeThemeColors(color);
            if (serialized === serializeThemeColors(savedThemeColor)) return;
            writePreference('theme-color', serialized);
            const added = [
                color.light !== savedThemeColor.light ? color.light : null,
                color.dark !== savedThemeColor.dark ? color.dark : null,
            ];
            if (added.some(Boolean)) {
                const history = recentThemeColors(readPreference('recent-theme-colors'), added);
                tryWritePreference('recent-theme-colors', JSON.stringify(history));
            }
            setThemeColor(color);
        },
        [savedThemeColor],
    );

    return {
        background,
        backgroundEffects,
        snowing,
        setBackgroundEffects,
        applyBackground,
        themeColor,
        setThemePreview,
        changeThemeColor,
        typography,
        savedTypography,
        savedThemeColor,
        setTypographyPreview,
        saveTypography,
    };
}
