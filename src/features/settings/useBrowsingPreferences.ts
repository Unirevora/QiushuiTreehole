import { useCallback, useMemo, useState } from 'react';
import { readPreference, stagePreference } from '../../lib/preferences';
import type { CommentViewMode } from '../../types';

export type ThreadPreferences = {
    highlightOwner: boolean;
    showNicknames: boolean;
    showActions: boolean;
};

export type BrowsingPreferences = {
    imageLayout: 'tiles' | 'album';
    showBackToTop: boolean;
    showTags: boolean;
    thread: ThreadPreferences;
};

export const defaultBrowsing: BrowsingPreferences = {
    imageLayout: 'tiles',
    showBackToTop: true,
    showTags: true,
    thread: { highlightOwner: true, showNicknames: true, showActions: true },
};

export function readBrowsingPreferences(): BrowsingPreferences {
    try {
        const stored = JSON.parse(readPreference('browsing') ?? 'null');
        return {
            imageLayout: stored?.imageLayout === 'album' ? 'album' : 'tiles',
            showBackToTop: stored?.showBackToTop !== false,
            showTags: stored?.showTags !== false,
            thread: {
                highlightOwner: stored?.thread?.highlightOwner !== false,
                showNicknames: stored?.thread?.showNicknames !== false,
                showActions: stored?.thread?.showActions !== false,
            },
        };
    } catch {
        return defaultBrowsing;
    }
}

export function useBrowsingPreferences(
    commentViewMode: CommentViewMode,
    changeCommentView: (mode: CommentViewMode) => void,
) {
    const [preferences, setPreferences] = useState(readBrowsingPreferences);
    const save = useCallback(
        (next: BrowsingPreferences, mode: CommentViewMode) => {
            const undo = preferences !== next ? stagePreference('browsing', JSON.stringify(next)) : undefined;
            try {
                if (commentViewMode !== mode) changeCommentView(mode);
            } catch (error) {
                undo?.();
                throw error;
            }
            setPreferences(next);
        },
        [preferences, commentViewMode, changeCommentView],
    );

    return useMemo(() => ({ preferences, save, commentViewMode }), [preferences, save, commentViewMode]);
}
