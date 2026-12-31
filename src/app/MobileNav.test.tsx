// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { expect, it, vi } from 'vitest';
import { MobileLayout } from '../lib/useMediaQuery';
import { androidBack } from './android';
import { FeedMasthead } from './FeedMasthead';
import { MobileNav } from './MobileNav';

it('writes from the middle action without changing feeds, losing the draft or hijacking scrolling', () => {
    const switchFeed = vi.fn();
    function Feed({ mobile }: { mobile: boolean }) {
        const [open, setOpen] = useState(false);
        const scroll = useRef<HTMLDivElement>(null);
        return (
            <MobileLayout value={mobile}>
                <div className="app-shell">
                    <main>
                        <FeedMasthead
                            mode="bookmarks"
                            tags={[]}
                            identities={[]}
                            showComposer
                            composing={mobile && open}
                            onCloseComposer={() => setOpen(false)}
                            scrollRef={scroll}
                            leafBalance={12}
                            onRefresh={vi.fn()}
                            onNotice={vi.fn()}
                            onPublished={vi.fn()}
                            onSelectIdentity={vi.fn()}
                        />
                        <div ref={scroll} role="region" />
                    </main>
                    {mobile && (
                        <MobileNav
                            mode="bookmarks"
                            onCompose={() => setOpen(true)}
                            onSwitchMode={switchFeed}
                        />
                    )}
                </div>
            </MobileLayout>
        );
    }

    const { rerender } = render(<Feed mobile />);
    const nav = screen.getByRole('navigation');
    const buttons = within(nav).getAllByRole('button');
    const compose = screen.getByRole('button', { name: '发布树洞' });
    expect(buttons).toHaveLength(5);
    expect(buttons[2]).toBe(compose);
    expect(buttons[1].getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('textbox')).toBeNull();
    const feed = screen.getByRole('region');
    expect(fireEvent.wheel(feed, { deltaY: 70 })).toBe(true);
    expect(androidBack()).toBe(false);
    compose.focus();
    fireEvent.click(compose);
    const draft = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '树洞内容' });
    expect(document.activeElement).toBe(draft);
    expect(nav.inert && feed.inert).toBe(true);
    fireEvent.change(draft, { target: { value: '半页草稿' } });
    fireEvent.click(screen.getByTitle('发布悬赏树洞'));
    fireEvent.click(screen.getByLabelText('发布标签'));
    expect(screen.getByLabelText('发布标签分类')).toBeTruthy();
    act(() => {
        expect(androidBack()).toBe(true);
    });
    expect(screen.queryByLabelText('发布标签分类')).toBeNull();
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => {
        expect(androidBack()).toBe(true);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(compose);
    expect(nav.inert || feed.inert).toBeFalsy();
    expect(switchFeed).not.toHaveBeenCalled();
    fireEvent.click(compose);
    expect(screen.getByDisplayValue('半页草稿')).toBe(draft);
    expect(screen.getByLabelText('悬赏树叶数')).toBeTruthy();
    rerender(<Feed mobile={false} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByDisplayValue('半页草稿')).toBe(draft);
});
