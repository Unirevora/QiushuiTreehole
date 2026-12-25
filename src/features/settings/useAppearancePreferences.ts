import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { readBackgroundEffects } from '../../lib/backgroundEffects';
import { loadCustomBackgroundUrl } from '../../lib/backgroundStore';
import { ensureBodyFont } from '../../lib/bodyFont';
import { useMotionSettings } from '../../lib/motion';
import { readPreference, writePreference } from '../../lib/preferences';
import { normalizeThemeColor, themeColorPalette } from '../../lib/themeColor';
import { readTypography, type Typography } from '../../lib/typography';

function releaseBackground(url: string | null | undefined) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
}

export function useAppearancePreferences() {
    const [background, setBackground] = useState<string | null>(null);
    // Each mount owns its URL. A missing URL means loading, null means explicitly cleared.
    const backgroundOwner = useRef<{ url?: string | null } | null>(null);
    const [backgroundEffects, setBackgroundEffects] = useState(readBackgroundEffects);
    const { reducedMotion, snowing } = useMotionSettings(backgroundEffects);
    const [savedThemeColor, setThemeColor] = useState(() =>
        normalizeThemeColor(readPreference('theme-color')),
    );
    const [themePreview, setThemePreview] = useState<string | null>();
    const themeColor = themePreview === undefined ? savedThemeColor : themePreview;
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
        if (!themeColor) return;
        const palette = themeColorPalette(themeColor);
        const variables = {
            '--custom-light-accent': palette.light,
            '--custom-dark-accent': palette.dark,
            '--custom-primary-action': palette.action,
            '--custom-dark-action': palette.darkAction,
            '--custom-primary-hover': 'color-mix(in srgb, var(--primary-action) 91%, black)',
            '--custom-primary-pressed': 'color-mix(in srgb, var(--primary-action) 80%, black)',
            '--custom-emblem-opacity': '0',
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
        root.style.setProperty('--reading-size', `${typography.size}px`);
        return () => {
            delete root.dataset.bodyFont;
            root.style.removeProperty('--reading-size');
        };
    }, [typography.font, typography.size]);

    useLayoutEffect(() => {
        const style = document.documentElement.style;
        style.setProperty('--control-blur', `${backgroundEffects.controlBlur}px`);
        return () => {
            style.removeProperty('--control-blur');
        };
    }, [backgroundEffects.controlBlur]);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.toggleAttribute('data-reduced-motion', reducedMotion);
        return () => root.removeAttribute('data-reduced-motion');
    }, [reducedMotion]);

    const saveTypography = useCallback((next: Typography) => {
        writePreference('typography', JSON.stringify(next));
        setSavedTypography(next);
    }, []);

    const changeThemeColor = useCallback((color: string | null) => {
        setThemeColor(color);
        writePreference('theme-color', color ?? '');
    }, []);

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
        savedReadingSize: savedTypography.size,
        setTypographyPreview,
        saveTypography,
    };
}
