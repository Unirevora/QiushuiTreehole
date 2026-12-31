import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { MobileLayout } from '../lib/useMediaQuery';

export function useFeedComposerFold(scrollRef: RefObject<HTMLDivElement | null>, showComposer = true) {
    const mobile = useContext(MobileLayout);
    const [collapsed, setCollapsed] = useState(!showComposer);
    const frame = useRef<HTMLDivElement>(null);
    const editor = useRef<HTMLDivElement>(null);
    const focusEditor = useRef(false);
    const composerHeight = useRef(0);
    const folded = useRef(!showComposer);
    const settledAt = useRef(0);

    // The composer folds and unfolds as one transition. The heading and the publish
    // button follow the same state, so they appear together with the fold.
    const setFold = useCallback((next: boolean) => {
        if (folded.current === next) return;
        folded.current = next;
        const node = frame.current;
        if (!node) return;

        settledAt.current =
            performance.now() + (parseFloat(getComputedStyle(node).transitionDuration) || 0) * 1000;
        node.style.height = `${next ? 0 : composerHeight.current}px`;
        setCollapsed(next);
    }, []);

    useLayoutEffect(() => {
        if (!mobile) setFold(!showComposer || Boolean(scrollRef.current?.scrollTop));
    }, [mobile, showComposer, scrollRef, setFold]);

    useEffect(() => {
        const node = editor.current;
        if (!node || mobile) return;
        const measure = () => {
            const height = node.offsetHeight;
            if (composerHeight.current === height) return;
            composerHeight.current = height;
            if (!folded.current) frame.current?.style.setProperty('height', `${height}px`);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, [mobile]);

    useEffect(() => {
        const viewport = scrollRef.current;
        if (!viewport) return;
        const editing = () => editor.current?.contains(document.activeElement) ?? false;
        // Folding is its own transition: the gesture that starts it does not scroll the
        // feed, so the first post stays whole instead of jumping half out of view.
        const consume = (delta: number) => {
            if (!delta || editing()) return false;
            if (delta > 0 && !folded.current) {
                setFold(true);
                return true;
            }
            if (showComposer && delta < 0 && folded.current && viewport.scrollTop === 0) {
                setFold(false);
                return true;
            }
            return false;
        };
        const onWheel = (event: WheelEvent) => {
            if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
            // Hold the feed still until the fold has settled, so a long gesture does
            // not drag the first post away while the composer is still dissolving.
            if (performance.now() < settledAt.current) {
                event.preventDefault();
                return;
            }
            if (consume(event.deltaY)) event.preventDefault();
        };
        let touchY = 0;
        const onTouchStart = (event: TouchEvent) => {
            touchY = event.touches[0]?.clientY ?? 0;
        };
        const onTouchMove = (event: TouchEvent) => {
            const y = event.touches[0]?.clientY ?? touchY;
            const delta = touchY - y;
            touchY = y;
            if (delta && consume(delta)) event.preventDefault();
        };
        // The ramp depends on the viewport height. Its length stays constant during scrolling.
        const readEdge = () => parseFloat(getComputedStyle(viewport).scrollPaddingBlockStart) || 1;
        let edge = readEdge();
        let progress: number | undefined;
        const updateEdge = (offset: number) => {
            const next = Math.max(0, Math.min(1, offset / edge));
            if (next === progress) return;
            if (progress === undefined || Boolean(next) !== Boolean(progress)) {
                viewport.toggleAttribute('data-past-start', next > 0);
            }
            viewport.style.setProperty('--feed-edge-progress', String(next));
            progress = next;
        };
        const measureEdge = () => {
            edge = readEdge();
            updateEdge(viewport.scrollTop);
        };
        const onScroll = () => {
            const offset = viewport.scrollTop;
            updateEdge(offset);
            if (mobile) return;
            if (offset > 0 && !folded.current) setFold(true);
            if (showComposer && offset === 0 && folded.current && performance.now() >= settledAt.current)
                setFold(false);
        };
        window.addEventListener('resize', measureEdge);
        window.visualViewport?.addEventListener('resize', measureEdge);
        if (!mobile) {
            viewport.addEventListener('wheel', onWheel, { passive: false });
            viewport.addEventListener('touchstart', onTouchStart, { passive: true });
            viewport.addEventListener('touchmove', onTouchMove, { passive: false });
        }
        viewport.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => {
            window.removeEventListener('resize', measureEdge);
            window.visualViewport?.removeEventListener('resize', measureEdge);
            viewport.removeEventListener('wheel', onWheel);
            viewport.removeEventListener('touchstart', onTouchStart);
            viewport.removeEventListener('touchmove', onTouchMove);
            viewport.removeEventListener('scroll', onScroll);
            viewport.removeAttribute('data-past-start');
            viewport.style.removeProperty('--feed-edge-progress');
        };
    }, [mobile, scrollRef, setFold, showComposer]);

    useLayoutEffect(() => {
        if (collapsed || !focusEditor.current) return;
        focusEditor.current = false;
        editor.current?.querySelector('textarea')?.focus({ preventScroll: true });
    }, [collapsed]);

    const openComposer = () => {
        focusEditor.current = true;
        setFold(false);
    };
    return { collapsed, frame, editor, openComposer, closeComposer: () => setFold(true) };
}
