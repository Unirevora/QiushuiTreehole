// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { expect, it } from 'vitest';
import { useFeedComposerFold } from './useFeedComposerFold';

function Feed({ show = true }: { show?: boolean }) {
    const viewport = useRef<HTMLDivElement>(null);
    const { collapsed, frame, editor, openComposer } = useFeedComposerFold(viewport, show);
    return (
        <>
            <div ref={frame}>
                <div ref={editor} inert={collapsed}>
                    <textarea />
                </div>
            </div>
            <button onClick={openComposer} hidden={!collapsed}>
                发布树洞
            </button>
            <div ref={viewport} role="feed" style={{ scrollPaddingBlockStart: '80px' }} />
        </>
    );
}

it('keeps a hidden composer folded at the top and preserves the draft when toggled', () => {
    const { getByRole, rerender } = render(<Feed show={false} />);
    const viewport = getByRole('feed');
    fireEvent.wheel(viewport, { deltaY: -20 });
    fireEvent.scroll(viewport);
    fireEvent.click(getByRole('button'));
    expect(document.activeElement).toBe(getByRole('textbox'));
    fireEvent.change(getByRole('textbox'), { target: { value: '未发送' } });
    rerender(<Feed show />);
    rerender(<Feed show={false} />);
    expect(getByRole('button')).toBeTruthy();
    rerender(<Feed show />);
    expect((getByRole('textbox') as HTMLTextAreaElement).value).toBe('未发送');
});

it('keeps the fold gesture separate from scrolling and focuses the reopened editor', () => {
    const { getByRole } = render(<Feed />);
    const viewport = getByRole('feed');
    expect(fireEvent.wheel(viewport, { deltaY: 20 })).toBe(false);
    expect(viewport.scrollTop).toBe(0);
    fireEvent.click(getByRole('button'));
    expect(document.activeElement).toBe(getByRole('textbox'));
    expect(fireEvent.wheel(viewport, { deltaY: 20 })).toBe(true);
});

it('updates the seam on resize and clears its progress on return to the top and unmount', () => {
    const { getByRole, unmount } = render(<Feed />);
    const viewport = getByRole('feed');
    const progress = () => viewport.style.getPropertyValue('--feed-edge-progress');
    viewport.scrollTop = 40;
    fireEvent.scroll(viewport);
    expect(progress()).toBe('0.5');
    expect(viewport.hasAttribute('data-past-start')).toBe(true);
    viewport.style.scrollPaddingBlockStart = '160px';
    fireEvent.resize(window);
    expect(progress()).toBe('0.25');
    viewport.scrollTop = 0;
    fireEvent.scroll(viewport);
    expect(progress()).toBe('0');
    expect(viewport.hasAttribute('data-past-start')).toBe(false);
    unmount();
    fireEvent.resize(window);
    expect(progress()).toBe('');
});
