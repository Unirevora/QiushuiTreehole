import type { Dispatch, SetStateAction } from 'react';
import type { BookmarkGroup, Hole } from '../../types';

/** The controller callbacks a memoized post card needs, kept independent of the app layer. */
export interface PostActions {
    setBookmarkMenuPid: Dispatch<SetStateAction<number | null>>;
    setCopyMenuPid: Dispatch<SetStateAction<number | null>>;
    copyHole: (hole: Hole, includeComments: boolean) => Promise<void>;
    toggleBookmarkDirect: (hole: Hole) => Promise<void>;
    toggleBookmarkFor: (hole: Hole, group: BookmarkGroup) => Promise<void>;
    createBookmarkFor: (hole: Hole, name: string) => Promise<void>;
    togglePraiseFor: (hole: Hole) => Promise<void>;
    copyPid: (pid: number) => Promise<void>;
    openReferencedPid: (pid: number, source: Hole) => Promise<void>;
}
