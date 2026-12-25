import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from '../lib/useMediaQuery';
import { prefersReducedMotion } from '../lib/motion';
import { readPreference, writePreference } from '../lib/preferences';
import type { ThemeMode } from '../types';

export function useTheme() {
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

    const saveMode = useCallback(
        (mode: ThemeMode) => {
            if (mode === themeMode) return;
            writePreference('theme', mode);
            setThemeMode(mode);
        },
        [themeMode],
    );

    const cycleTheme = useCallback(() => {
        if (themeMode === 'system') saveMode(systemIsDark ? 'light' : 'dark');
        else if (themeMode === 'light') saveMode(systemIsDark ? 'dark' : 'system');
        else saveMode(systemIsDark ? 'system' : 'light');
    }, [systemIsDark, themeMode, saveMode]);

    const themePicker = useMemo(
        () => ({
            selected: next,
            preview: setDraft,
            save: () => saveMode(requested),
            cancel: () => setDraft(undefined),
        }),
        [next, requested, saveMode],
    );

    return { themeMode, cycleTheme, themePicker };
}

export type ThemePicker = ReturnType<typeof useTheme>['themePicker'];
