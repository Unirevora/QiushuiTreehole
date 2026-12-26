import type { BlockingFilter } from '../lib/blockingWords';
import { useCallback, useEffect, useRef, useState } from 'react';
import { holeCache } from '../api';
import { createDiscussionCache } from '../lib/discussionCache';
import { readPreference, writePreference } from '../lib/preferences';
import type { CommentViewMode, Hole } from '../types';

export function useDiscussionNavigation({
    holes,
    blocking,
    setToast,
}: {
    holes: Hole[];
    blocking: BlockingFilter;
    setToast: (message: string) => void;
}) {
    const [commentViewMode, setCommentViewMode] = useState<CommentViewMode>(() =>
        readPreference('comment-view') === 'inline' ? 'inline' : 'modal',
    );
    const [selectedHole, setSelectedHole] = useState<Hole | null>(null);
    const [detailStack, setDetailStack] = useState<Hole[]>([]);
    const [discussionCache] = useState(createDiscussionCache);
    const [detailLoadingPid, setDetailLoadingPid] = useState<number | null>(null);
    const [expandedCommentPids, setExpandedCommentPids] = useState<Set<number>>(() => new Set());
    const detailRequestController = useRef<AbortController | null>(null);
    // Memoized rows keep the actions below stable while still reading the latest feed.
    const holesRef = useRef(holes);
    holesRef.current = holes;
    const blockingRef = useRef(blocking);
    blockingRef.current = blocking;

    const cancelDetailRequest = useCallback(() => {
        detailRequestController.current?.abort();
        detailRequestController.current = null;
        setDetailLoadingPid(null);
    }, []);

    useEffect(() => () => detailRequestController.current?.abort(), []);

    const closeHoleDetails = useCallback(() => {
        cancelDetailRequest();
        setDetailStack([]);
    }, [cancelDetailRequest]);

    useEffect(() => {
        if (!blocking.hasHiddenRules) return;
        // Accepting an answer can make a previously visible bounty match the local rules.
        if (selectedHole && blocking.hides(selectedHole)) setSelectedHole(null);
        if (detailStack.some(blocking.hides)) closeHoleDetails();
    }, [blocking, selectedHole, detailStack, closeHoleDetails]);

    const goBackInHoleDetails = useCallback(() => {
        cancelDetailRequest();
        setDetailStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
    }, [cancelDetailRequest]);

    const changeCommentView = useCallback(
        (mode: CommentViewMode) => {
            writePreference('comment-view', mode);
            if (mode === 'inline' && selectedHole) {
                setExpandedCommentPids((pids) => new Set(pids).add(selectedHole.pid));
                setSelectedHole(null);
            }
            setCommentViewMode(mode);
        },
        [selectedHole],
    );

    const openComments = useCallback(
        (hole: Hole) => {
            if (blockingRef.current.hides(hole)) return;
            cancelDetailRequest();
            if (commentViewMode === 'modal') {
                setSelectedHole(hole);
                return;
            }
            setExpandedCommentPids((current) => {
                const next = new Set(current);
                if (next.has(hole.pid)) next.delete(hole.pid);
                else next.add(hole.pid);
                return next;
            });
        },
        [commentViewMode, cancelDetailRequest],
    );

    const closeInlineComments = useCallback((pid: number) => {
        setExpandedCommentPids((current) => {
            const next = new Set(current);
            next.delete(pid);
            return next;
        });
    }, []);

    // A notification starts a new stack. A reference retains the current path for the back button.
    const openHoleDetails = useCallback(
        async (pid: number, source?: Hole) => {
            if (!Number.isSafeInteger(pid) || pid <= 0 || pid === source?.pid) return;
            detailRequestController.current?.abort();
            const controller = new AbortController();
            detailRequestController.current = controller;
            setSelectedHole(null);
            setDetailStack((current) => {
                if (!source) return [];
                return current.length ? current : [source];
            });
            setDetailLoadingPid(pid);
            try {
                const target =
                    holesRef.current.find((hole) => hole.pid === pid) ??
                    (await holeCache.load(pid, controller.signal));
                if (controller.signal.aborted) return;
                const filter = blockingRef.current;
                if (filter.hides(target)) {
                    setToast('这条树洞已被屏蔽');
                    return;
                }
                setDetailStack((current) =>
                    current.at(-1)?.pid === target.pid ? current : [...current, target],
                );
            } catch (error) {
                if (!controller.signal.aborted && (error as Error)?.name !== 'AbortError') {
                    setToast(error instanceof Error ? error.message : `无法打开 #${pid}`);
                }
            } finally {
                if (detailRequestController.current === controller) {
                    detailRequestController.current = null;
                    setDetailLoadingPid(null);
                }
            }
        },
        [setToast],
    );

    const resetDiscussions = useCallback(() => {
        closeHoleDetails();
        setSelectedHole(null);
        setExpandedCommentPids(new Set());
    }, [closeHoleDetails]);

    const mapOpenHoles = useCallback((update: (hole: Hole) => Hole) => {
        setSelectedHole((current) => (current ? update(current) : current));
        setDetailStack((current) => (current.length ? current.map(update) : current));
    }, []);

    return {
        commentViewMode,
        selectedHole,
        setSelectedHole,
        detailStack,
        discussionCache,
        detailLoadingPid,
        expandedCommentPids,
        changeCommentView,
        openComments,
        closeInlineComments,
        closeHoleDetails,
        goBackInHoleDetails,
        openHoleDetails,
        resetDiscussions,
        mapOpenHoles,
        currentDetailHole: detailStack.at(-1) ?? null,
    };
}
