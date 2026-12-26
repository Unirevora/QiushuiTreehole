import type { Dispatch, SetStateAction } from 'react';
import type { BookmarkGroup, Hole } from '../../types';

/** The controller callbacks a memoized post card needs, kept independent of the app layer. */
export interface PostActions {
    setBookmarkMenuPid: Dispatch<SetStateAction<number | null>>;
    setCopyMenuPid: Dispatch<SetStateAction<number | null>>;
    copyHole: (hole: Hole, includeComments: boolean) => Promise<void>;
    changeBookmark: (hole: Hole, destination?: BookmarkGroup | string) => Promise<void>;
    togglePraiseFor: (hole: Hole) => Promise<void>;
    copyPid: (pid: number) => Promise<void>;
    openHoleDetails: (pid: number, source?: Hole) => Promise<void>;
}
