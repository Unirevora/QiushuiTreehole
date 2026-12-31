// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { expect, it, vi } from 'vitest';
import { PullToRefresh } from './PullToRefresh';

const finger = (clientY: number, clientX = 120) => ({ identifier: 1, clientX, clientY });
const begin = (target: Element, x?: number) => fireEvent.touchStart(target, { touches: [finger(100, x)] });
const move = (target: Element, y: number, x?: number) =>
    fireEvent.touchMove(target, { touches: [finger(y, x)] });
const release = (target: Element) => fireEvent.touchEnd(target, { touches: [] });

function setup() {
    const refresh = vi.fn();
    function Feed() {
        const feed = useRef<HTMLDivElement>(null);
        const [pending, setPending] = useState(false);
        return (
            <div ref={feed} role="region">
                <PullToRefresh
                    scrollRef={feed}
                    pending={pending}
                    onRefresh={() => {
                        refresh();
                        setPending(true);
                    }}
                />
                <article>帖子</article>
                <div className="comments-inline">评论</div>
                <div className="popover">菜单</div>
                <button onClick={() => setPending(false)}>完成</button>
            </div>
        );
    }
    render(<Feed />);
    return { feed: screen.getByRole('region'), post: screen.getByRole('article'), refresh };
}

it('arms on a deliberate pull, refreshes once on release and waits for the current feed', () => {
    const { post, refresh } = setup();
    begin(post);
    expect(move(post, 138)).toBe(false);
    expect(screen.getByRole('status').textContent).toBe('下拉刷新');
    move(post, 180);
    expect(screen.getByRole('status').textContent).toBe('松开刷新');
    expect(refresh).not.toHaveBeenCalled();
    release(post);
    expect(screen.getByRole('status').textContent).toBe('正在刷新');
    begin(post);
    expect(move(post, 210)).toBe(true);
    release(post);
    expect(refresh).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText('完成'));
    expect(screen.queryByRole('status')).toBeNull();
    begin(post);
    move(post, 196);
    release(post);
    expect(refresh).toHaveBeenCalledTimes(2);
});

it('cancels on retreat, interruption, multi-touch, resize and text selection', () => {
    const { post, refresh } = setup();
    for (const interrupt of [
        () => move(post, 155),
        () => fireEvent.touchCancel(post),
        () => fireEvent.touchMove(post, { touches: [finger(188), finger(189, 160)] }),
        () => fireEvent.resize(window),
        () => window.getSelection()?.selectAllChildren(post),
    ]) {
        begin(post);
        move(post, 195);
        interrupt();
        release(post);
        window.getSelection()?.removeAllRanges();
        expect(screen.queryByRole('status')).toBeNull();
    }
    expect(refresh).not.toHaveBeenCalled();
});

it('leaves native scrolling, edge swipes, nested content and horizontal gestures alone', () => {
    const { feed, post, refresh } = setup();
    for (const target of [screen.getByText('评论'), screen.getByText('菜单')]) {
        begin(target);
        expect(move(target, 200)).toBe(true);
        release(target);
    }
    feed.scrollTop = 100;
    fireEvent.scroll(feed);
    begin(post);
    expect(move(post, 200)).toBe(true);
    feed.scrollTop = 0;
    fireEvent.scroll(feed);
    expect(move(post, 320)).toBe(true);
    release(post);
    for (const [startX, x, y] of [
        [120, 170, 108],
        [120, 120, 75],
        [5, 5, 180],
    ]) {
        begin(post, startX);
        expect(move(post, y, x)).toBe(true);
        expect(move(post, 230)).toBe(true);
        release(post);
    }
    expect(refresh).not.toHaveBeenCalled();
});
