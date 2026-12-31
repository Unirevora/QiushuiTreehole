import { useEffect, useState, type RefObject } from 'react';
import { Refresh3Regular } from '../components/icons';
import { ICON_SIZE } from '../components/iconSizes';

const THRESHOLD = 76;
const EDGE = 16;
const EXCLUDED = '.comments-inline, .popover, .composer, input, textarea, select, [contenteditable]';

export function PullToRefresh({
    scrollRef,
    pending,
    onRefresh,
}: {
    scrollRef: RefObject<HTMLDivElement | null>;
    pending: boolean;
    onRefresh: () => void;
}) {
    const [pull, setPull] = useState<number | 'refreshing'>(0);
    const refreshing = pull === 'refreshing';

    useEffect(() => {
        if (refreshing && !pending) setPull(0);
    }, [refreshing, pending]);

    useEffect(() => {
        const viewport = scrollRef.current;
        if (!viewport || pending) return;
        let start: Touch | undefined;
        let distance = 0;
        let listening = false;

        const cancel = () => {
            if (!start) return;
            start = undefined;
            distance = 0;
            setPull(0);
        };
        const begin = (event: TouchEvent) => {
            cancel();
            const touch = event.touches[0];
            if (
                event.touches.length !== 1 ||
                viewport.scrollTop > 0 ||
                touch.clientX < EDGE ||
                touch.clientX > window.innerWidth - EDGE ||
                (event.target instanceof Element && event.target.closest(EXCLUDED)) ||
                document.getSelection()?.isCollapsed === false
            )
                return;
            start = touch;
        };
        const move = (event: TouchEvent) => {
            if (!start) return;
            const touch = event.touches[0];
            if (
                event.touches.length !== 1 ||
                touch.identifier !== start.identifier ||
                !event.cancelable ||
                event.defaultPrevented ||
                viewport.scrollTop > 0 ||
                document.getSelection()?.isCollapsed === false
            )
                return cancel();
            const dy = touch.clientY - start.clientY;
            const dx = Math.abs(touch.clientX - start.clientX);
            if (!distance && Math.max(dx, Math.abs(dy)) < 5) return;
            if (dy <= dx) return cancel();
            event.preventDefault();
            distance = dy;
            setPull(dy);
        };
        const release = (event: TouchEvent) => {
            if (!start) return;
            if (
                distance < THRESHOLD ||
                event.touches.length ||
                viewport.scrollTop > 0 ||
                document.getSelection()?.isCollapsed === false
            )
                return cancel();
            start = undefined;
            distance = 0;
            setPull('refreshing');
            onRefresh();
        };

        // Only the top of the feed needs a blocking listener. Long scrolls stay native.
        const sync = () => {
            const top = viewport.scrollTop <= 0;
            if (top === listening) return;
            listening = top;
            if (top) viewport.addEventListener('touchmove', move, { passive: false });
            else {
                viewport.removeEventListener('touchmove', move);
                cancel();
            }
        };
        sync();
        viewport.addEventListener('scroll', sync, { passive: true });
        viewport.addEventListener('touchstart', begin, { passive: true });
        viewport.addEventListener('touchend', release, { passive: true });
        viewport.addEventListener('touchcancel', cancel, { passive: true });
        window.addEventListener('resize', cancel);
        return () => {
            cancel();
            viewport.removeEventListener('scroll', sync);
            viewport.removeEventListener('touchstart', begin);
            viewport.removeEventListener('touchmove', move);
            viewport.removeEventListener('touchend', release);
            viewport.removeEventListener('touchcancel', cancel);
            window.removeEventListener('resize', cancel);
        };
    }, [onRefresh, pending, scrollRef]);

    const progress = refreshing ? 1 : pull / THRESHOLD;
    const ready = progress >= 1;
    // The first 76px reveal 46px of space. Continued pulling meets more resistance.
    const height = refreshing ? 40 : 72 * (1 - Math.exp(-progress));
    return (
        <div
            className="pull-to-refresh"
            data-pulling={(!refreshing && progress > 0) || undefined}
            data-ready={ready || undefined}
            aria-hidden={!progress}
            role="status"
            style={{ height, opacity: Math.max(0, Math.min(1, (height - 14) / 12)) }}
        >
            <Refresh3Regular
                size={ICON_SIZE.action}
                aria-hidden="true"
                className={refreshing ? 'spin' : undefined}
                style={{ rotate: `${Math.min(progress, 1) * 360}deg` }}
            />
            {refreshing ? '正在刷新' : ready ? '松开刷新' : '下拉刷新'}
        </div>
    );
}
