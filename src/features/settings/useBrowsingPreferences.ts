import { useCallback, useMemo, useState } from 'react';
import { readPreference, stagePreference } from '../../lib/preferences';
import type { CommentViewMode } from '../../types';

export type ThreadPreferences = {
    defaultSort: 'asc' | 'desc' | 'last';
    highlightOwner: boolean;
    showNicknames: boolean;
    showActions: boolean;
};

export type BrowsingPreferences = {
    imageLayout: 'tiles' | 'album';
    density: 'compact' | 'standard' | 'relaxed';
    collapsedLines: 4 | 8 | 12 | 'full';
    showComposer: boolean;
    openCommentsOnCardClick: boolean;
    manualImages: boolean;
    showBackToTop: boolean;
    showTags: boolean;
    thread: ThreadPreferences;
};

export const defaultBrowsing: BrowsingPreferences = {
    imageLayout: 'tiles',
    density: 'standard',
    collapsedLines: 8,
    showComposer: true,
    openCommentsOnCardClick: true,
    manualImages: false,
    showBackToTop: true,
    showTags: true,
    thread: { defaultSort: 'asc', highlightOwner: true, showNicknames: true, showActions: true },
};

export function readBrowsingPreferences(): BrowsingPreferences {
    try {
        const stored = JSON.parse(readPreference('browsing') ?? 'null');
        const lines = stored?.collapsedLines;
        const sort = stored?.thread?.defaultSort;
        return {
            imageLayout: stored?.imageLayout === 'album' ? 'album' : 'tiles',
            density:
                stored?.density === 'compact' || stored?.density === 'relaxed' ? stored.density : 'standard',
            collapsedLines: lines === 4 || lines === 12 || lines === 'full' ? lines : 8,
            showComposer: stored?.showComposer !== false,
            openCommentsOnCardClick: stored?.openCommentsOnCardClick !== false,
            manualImages: stored?.manualImages === true,
            showBackToTop: stored?.showBackToTop !== false,
            showTags: stored?.showTags !== false,
            thread: {
                defaultSort: sort === 'desc' || sort === 'last' ? sort : 'asc',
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
