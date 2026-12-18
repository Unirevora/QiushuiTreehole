import {
    useCallback,
    useLayoutEffect,
    useRef,
    type ComponentPropsWithoutRef,
    type CSSProperties,
} from 'react';

// Side rails use fixed-height grid rows, so a selection change needs no DOM measurement.
export function railSelection(index: number) {
    return { '--rail-index': index } as CSSProperties;
}

export function useSlidingSelection<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const updateIndicator = useCallback(() => {
        const track = ref.current;
        const selected = track?.querySelector<HTMLElement>(
            ':scope > [aria-selected="true"], :scope > [aria-current="page"], :scope > label:has(input:checked)',
        );
        if (!track || !selected?.offsetWidth) return;
        track.style.setProperty('--segment-x', `${selected.offsetLeft}px`);
        track.style.setProperty('--segment-width', `${selected.offsetWidth}px`);
        track.dataset.indicator = '';
    }, []);

    useLayoutEffect(updateIndicator);
    useLayoutEffect(() => {
        const track = ref.current;
        if (!track) return;
        const observer = new ResizeObserver(updateIndicator);
        observer.observe(track);
        for (const option of track.children) observer.observe(option);
        return () => observer.disconnect();
    }, [updateIndicator]);
    return ref;
}

export function SegmentedControl({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    const ref = useSlidingSelection<HTMLDivElement>();
    return <div ref={ref} className={className ? `segmented ${className}` : 'segmented'} {...props} />;
}
