import { ArrowToUpRegular } from '@mingcute/react/core-regular';
import { useEffect, useState, type RefObject } from 'react';
import { ICON_SIZE } from '../components/iconSizes';

const VISIBLE_AFTER_PX = 640;

export function BackToTop({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const viewport = scrollRef.current;
        if (!viewport) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            setVisible(viewport.scrollTop > VISIBLE_AFTER_PX);
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };
        update();
        viewport.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            viewport.removeEventListener('scroll', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, [scrollRef]);

    return (
        <button
            type="button"
            className="back-to-top glass-surface"
            data-visible={visible ? '' : undefined}
            inert={!visible}
            aria-label="回到顶部"
            title="回到顶部"
            onClick={() =>
                scrollRef.current?.scrollTo({
                    top: 0,
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                        ? 'auto'
                        : 'smooth',
                })
            }
        >
            <ArrowToUpRegular size={ICON_SIZE.chrome} />
        </button>
    );
}
