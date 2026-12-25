import { useCallback, useMemo, useState } from 'react';
import { readPreference, writePreference } from '../../lib/preferences';
import type { CommentViewMode } from '../../types';

export type BrowsingPreferences = {
    imageLayout: 'tiles' | 'album';
    showBackToTop: boolean;
    showTags: boolean;
};

export const defaultBrowsing: BrowsingPreferences = {
    imageLayout: 'tiles',
    showBackToTop: true,
    showTags: true,
};

export function readBrowsingPreferences(): BrowsingPreferences {
    try {
        const stored = JSON.parse(readPreference('browsing') ?? 'null');
        return {
            imageLayout: stored?.imageLayout === 'album' ? 'album' : 'tiles',
            showBackToTop: stored?.showBackToTop !== false,
            showTags: stored?.showTags !== false,
        };
    } catch {
        return defaultBrowsing;
    }
}

export function useBrowsingPreferences(commentViewMode: CommentViewMode, toggleCommentView: () => void) {
    const [preferences, setPreferences] = useState(readBrowsingPreferences);
    const [open, setOpen] = useState(false);
    const show = useCallback(() => setOpen(true), []);
    const close = useCallback(() => setOpen(false), []);
    const save = useCallback(
        (next: BrowsingPreferences, mode: CommentViewMode) => {
            writePreference('browsing', JSON.stringify(next));
            setPreferences(next);
            // The top bar and this dialog share the existing comment navigation state.
            if (commentViewMode !== mode) toggleCommentView();
            close();
        },
        [commentViewMode, toggleCommentView, close],
    );

    return useMemo(
        () => ({ preferences, open, show, close, save, commentViewMode }),
        [preferences, open, show, close, save, commentViewMode],
    );
}
