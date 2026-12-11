import { ArrowToUpRegular } from '@mingcute/react/core-regular';
import { useEffect, useState } from 'react';
import { ICON_SIZE } from '../components/iconSizes';

const VISIBLE_AFTER_PX = 640;

export function BackToTop() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            setVisible(window.scrollY > VISIBLE_AFTER_PX);
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <button
            type="button"
            className="back-to-top glass-surface"
            data-visible={visible ? '' : undefined}
            inert={!visible}
            aria-label="回到顶部"
            title="回到顶部"
            onClick={() =>
                window.scrollTo({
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
