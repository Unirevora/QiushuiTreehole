import { createContext, useContext, useLayoutEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion, sheetTiming } from './motion';

// A discussion keeps its height when a quoted post replaces the keyed panel.
export const SheetHeightContext = createContext<RefObject<number | undefined> | null>(null);

export function useSheetHeight(
    ref: RefObject<HTMLElement | null>,
    active: boolean,
    measureKey: string,
    pending = false,
) {
    const localHeight = useRef<number>(undefined);
    const previousHeight = useContext(SheetHeightContext) ?? localHeight;
    const animation = useRef<Animation | undefined>(undefined);

    useLayoutEffect(() => {
        const sheet = ref.current;
        if (!active || !sheet) {
            previousHeight.current = undefined;
            return;
        }
        // Keep the starting height current after text wraps, images load or the composer grows.
        const observer = new ResizeObserver(([entry]) => {
            if (entry && animation.current?.playState !== 'running') {
                previousHeight.current = entry.borderBoxSize?.[0]?.blockSize ?? sheet.offsetHeight;
            }
        });
        observer.observe(sheet, { box: 'border-box' });
        return () => {
            observer.disconnect();
            if (animation.current?.playState === 'running' && sheet.isConnected)
                previousHeight.current = sheet.offsetHeight;
            animation.current?.cancel();
            animation.current = undefined;
        };
    }, [active, previousHeight, ref]);

    useLayoutEffect(() => {
        const sheet = ref.current;
        if (!active || !sheet) return;
        // Retarget before paint. The flex container and its scrolling area resize together.
        const from = animation.current?.playState === 'running' ? sheet.offsetHeight : previousHeight.current;
        animation.current?.cancel();
        // While navigating or switching tabs, don't shrink to a placeholder and grow back.
        if (pending && from !== undefined) {
            sheet.style.height = `${from}px`;
            return () => {
                sheet.style.removeProperty('height');
            };
        }
        const height = sheet.offsetHeight;
        previousHeight.current = height;
        if (from === undefined || Math.abs(from - height) < 1 || prefersReducedMotion()) return;
        animation.current = sheet.animate(
            [{ height: `${from}px` }, { height: `${height}px` }],
            sheetTiming(sheet, 'resize'),
        );
    }, [active, measureKey, pending, previousHeight, ref]);
}
