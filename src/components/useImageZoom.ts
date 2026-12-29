import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';

const MIN = 0.25;
const MAX = 8;
const FIT = { scale: 1, x: 0, y: 0 };

function limit(offset: number, size: number, viewport: number) {
    const edge = Math.max(0, (size - viewport) / 2);
    return Math.max(-edge, Math.min(edge, offset));
}

export function useImageZoom(dialog: RefObject<HTMLDialogElement | null>) {
    const stage = useRef<HTMLDivElement>(null);
    const image = useRef<HTMLImageElement>(null);
    const [view, setView] = useState(FIT);
    const drag = useRef<{ id: number; x: number; y: number } | null>(null);

    const move = useCallback((update: (current: typeof FIT) => typeof FIT) => {
        const frame = stage.current;
        const img = image.current;
        if (!frame || !img) return;
        const width = img.offsetWidth;
        const height = img.offsetHeight;
        const { clientWidth, clientHeight } = frame;
        setView((current) => {
            const next = update(current);
            const { scale } = next;
            const x = limit(next.x, width * scale, clientWidth);
            const y = limit(next.y, height * scale, clientHeight);
            return scale === current.scale && x === current.x && y === current.y ? current : { scale, x, y };
        });
    }, []);

    const zoom = useCallback(
        (change: (scale: number) => number, point?: { clientX: number; clientY: number }) => {
            const bounds = stage.current?.getBoundingClientRect();
            if (!bounds) return;
            const x = point ? point.clientX - bounds.left - bounds.width / 2 : 0;
            const y = point ? point.clientY - bounds.top - bounds.height / 2 : 0;
            move((current) => {
                const scale = Math.max(MIN, Math.min(MAX, change(current.scale)));
                const ratio = scale / current.scale;
                return { scale, x: x + (current.x - x) * ratio, y: y + (current.y - y) * ratio };
            });
        },
        [move],
    );

    useEffect(() => {
        const layer = dialog.current;
        if (!layer || !stage.current) return;
        const wheel = (event: WheelEvent) => {
            event.preventDefault();
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? layer.clientHeight : 1;
            const delta = Math.max(-160, Math.min(160, event.deltaY * unit));
            zoom((scale) => scale * Math.exp(-delta * 0.002), event);
        };
        layer.addEventListener('wheel', wheel, { passive: false });
        const observer = new ResizeObserver(() => move((current) => current));
        observer.observe(stage.current);
        return () => {
            layer.removeEventListener('wheel', wheel);
            observer.disconnect();
        };
    }, [dialog, move, zoom]);

    const reset = () => {
        drag.current = null;
        setView(FIT);
    };
    return {
        stage,
        image,
        reset,
        scale: view.scale,
        canShrink: view.scale > MIN,
        canGrow: view.scale < MAX,
        grow: () => zoom((scale) => scale + 0.25),
        shrink: () => zoom((scale) => scale - 0.25),
        imageProps: {
            style: { transform: `translate3d(${view.x}px,${view.y}px,0) scale(${view.scale})` },
            onDoubleClick: (event: React.MouseEvent) => (view.scale === 1 ? zoom(() => 2, event) : reset()),
            onPointerDown: (event: PointerEvent<HTMLImageElement>) => {
                if (view.scale <= 1 || event.button !== 0 || !event.isPrimary) return;
                drag.current = { id: event.pointerId, x: event.clientX - view.x, y: event.clientY - view.y };
                event.currentTarget.setPointerCapture(event.pointerId);
            },
            onPointerMove: (event: PointerEvent<HTMLImageElement>) => {
                const start = drag.current;
                if (!start || start.id !== event.pointerId) return;
                const x = event.clientX - start.x;
                const y = event.clientY - start.y;
                move((current) => ({ ...current, x, y }));
            },
            onLostPointerCapture: () => {
                drag.current = null;
            },
        },
    };
}
