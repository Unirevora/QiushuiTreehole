import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { READING_LAYOUT_CHANGE } from '../../lib/typography';

function resizeComposer(textarea: HTMLTextAreaElement) {
    const from = textarea.offsetHeight;
    const style = getComputedStyle(textarea);
    const minimum = Number.parseFloat(style.minHeight);
    const limit = Number.parseFloat(style.maxHeight) || Infinity;
    // At either bound we can often rule out a size change without collapsing
    // the field and forcing another layout. Never interrupt an ongoing resize.
    const target = textarea.style.height;
    if (!target || Math.round(Number.parseFloat(target)) === from) {
        if (from === Math.round(minimum) && textarea.scrollHeight <= from) return;
        if (from === Math.round(limit) && textarea.scrollHeight > from) return;
    }
    const scrollTop = textarea.scrollTop;

    // Measure the natural height before animating from the current rendered height.
    textarea.style.transition = 'none';
    textarea.style.height = '0px';
    const to = Math.min(textarea.scrollHeight, limit);
    textarea.style.height = `${from}px`;
    void textarea.offsetHeight;
    textarea.style.removeProperty('transition');
    textarea.style.height = `${to}px`;
    textarea.scrollTop = scrollTop;
}

function observeComposerLayout(textarea: HTMLTextAreaElement) {
    let width: number | undefined;
    let frame: number | undefined;
    let mounted = true;

    // Height writes inside ResizeObserver can invalidate the same delivery cycle.
    const scheduleResize = () => {
        if (!mounted || frame !== undefined) return;
        frame = requestAnimationFrame(() => {
            frame = undefined;
            resizeComposer(textarea);
        });
    };
    const observer = new ResizeObserver(([entry]) => {
        // Layout width determines wrapping. The sheet's animated scale only changes visual bounds.
        if (entry.contentRect.width === width) return;
        width = entry.contentRect.width;
        scheduleResize();
    });
    observer.observe(textarea);
    // The keyboard can change the height limit without changing line wrapping.
    window.addEventListener('resize', scheduleResize);
    // A different typeface or line height can reflow a draft without changing its width.
    window.addEventListener(READING_LAYOUT_CHANGE, scheduleResize);
    document.fonts?.addEventListener?.('loadingdone', scheduleResize);
    void document.fonts?.ready.then(scheduleResize);

    return () => {
        mounted = false;
        window.removeEventListener('resize', scheduleResize);
        window.removeEventListener(READING_LAYOUT_CHANGE, scheduleResize);
        document.fonts?.removeEventListener?.('loadingdone', scheduleResize);
        observer.disconnect();
        if (frame !== undefined) cancelAnimationFrame(frame);
    };
}

export function ComposerInput({
    value,
    onChange,
    placeholder,
    placeholders,
    ...props
}: Pick<ComponentProps<'textarea'>, 'placeholder' | 'aria-label' | 'maxLength'> & {
    value: string;
    onChange: (value: string) => void;
    placeholders?: readonly string[];
}) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [defaultPlaceholder] = useState(
        () => placeholders?.[Math.floor(Math.random() * placeholders.length)],
    );

    useLayoutEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) resizeComposer(textarea);
    }, [value]);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) return observeComposerLayout(textarea);
    }, []);

    return (
        <textarea
            {...props}
            placeholder={placeholder ?? defaultPlaceholder}
            ref={textareaRef}
            value={value}
            onChange={(event) => onChange(event.currentTarget.value)}
            rows={1}
        />
    );
}
