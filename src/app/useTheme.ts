import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from '../lib/useMediaQuery';
import { prefersReducedMotion } from '../lib/motion';
import { readPreference, stagePreference, tryWritePreference } from '../lib/preferences';
import type { ThemeMode } from '../types';

export function useTheme(onNotice?: (message: string) => void) {
    const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
        const stored = readPreference('theme');
        return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    });

    const [draft, setDraft] = useState<ThemeMode>();
    const systemIsDark = useMediaQuery('(prefers-color-scheme: dark)');
    const requested = draft ?? themeMode;
    const next = requested === 'system' ? (systemIsDark ? 'dark' : 'light') : requested;
    useEffect(() => {
        const root = document.documentElement;
        const apply = () => {
            root.dataset.treeholeTheme = next;
        };
        if (
            root.dataset.treeholeTheme &&
            root.dataset.treeholeTheme !== next &&
            // A document snapshot would intercept a quick click on the dialog backdrop.
            draft === undefined &&
            document.startViewTransition &&
            !prefersReducedMotion()
        ) {
            // Resizing can skip the animation and reject ready. The browser still runs apply.
            const transition = document.startViewTransition(apply);
            void transition.ready.catch(() => {});
        } else {
            apply();
        }
    }, [next, draft]);

    const cycleTheme = useCallback(() => {
        const system = systemIsDark ? 'dark' : 'light';
        const opposite = systemIsDark ? 'light' : 'dark';
        const mode = themeMode === 'system' ? opposite : themeMode === opposite ? system : 'system';
        if (!tryWritePreference('theme', mode)) onNotice?.('浏览器无法保存外观，本次切换仅在当前页面生效');
        setThemeMode(mode);
    }, [systemIsDark, themeMode, onNotice]);

    const themePicker = useMemo(
        () => ({
            selected: requested,
            effective: next,
            changed: requested !== themeMode,
            preview: setDraft,
            save: (saveColor: () => void) => {
                if (requested === themeMode) return saveColor();
                const undo = stagePreference('theme', requested);
                try {
                    saveColor();
                } catch (error) {
                    undo();
                    throw error;
                }
                setThemeMode(requested);
            },
            cancel: () => setDraft(undefined),
        }),
        [next, requested, themeMode],
    );

    return { themeMode, cycleTheme, themePicker };
}

export type ThemePicker = ReturnType<typeof useTheme>['themePicker'];
