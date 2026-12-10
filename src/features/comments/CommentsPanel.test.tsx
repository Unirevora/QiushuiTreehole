// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Hole } from '../../types';
import { CommentsPanel } from './CommentsPanel';

const hole: Hole = {
    pid: 39403318,
    text: '出两张今晚的票',
    type: 'text',
    timestamp: Math.floor(Date.now() / 1000) - 3600,
    likenum: 3,
    reply: 2,
    is_follow: 0,
};

function renderPanel() {
    const handlers = {
        onClose: vi.fn(),
        onCommentPublished: vi.fn(),
        onBestAnswerSelected: vi.fn(),
        onNotice: vi.fn(),
        onReport: vi.fn(),
        onPid: vi.fn(),
    };
    const { container } = render(
        <CommentsPanel hole={hole} displayMode="inline" identities={[]} {...handlers} />,
    );
    return { ...handlers, container };
}

describe('CommentsPanel', () => {
    it('lists the comments of the hole', async () => {
        renderPanel();

        expect(await screen.findByText('我这里刚好多一张同场票，可以一起从东门过去。')).toBeTruthy();
        expect(screen.getByRole('heading', { name: /2 条评论/ })).toBeTruthy();
        expect(screen.getByText('蹲一个结束后的返图。')).toBeTruthy();
    });

    it('filters the thread down to the hole owner', async () => {
        renderPanel();
        await screen.findByText('蹲一个结束后的返图。');

        const ownerFilter = screen.getByRole('button', { name: '只看洞主' });
        fireEvent.click(ownerFilter);

        expect(ownerFilter.getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByText('暂时没有 洞主 的回复')).toBeTruthy();
    });

    it('reloads the thread newest first', async () => {
        const { container } = renderPanel();
        await screen.findByText('蹲一个结束后的返图。');

        fireEvent.click(screen.getByRole('button', { name: '最新' }));
        await screen.findByText('蹲一个结束后的返图。');

        const [firstRow] = [...container.querySelectorAll('.comment-row')];
        expect(firstRow?.textContent).toContain('蹲一个结束后的返图。');
    });

    it('reports a comment through the shared handler', async () => {
        const { onReport } = renderPanel();
        await screen.findByText('蹲一个结束后的返图。');

        fireEvent.click(screen.getByRole('button', { name: '举报 Bob 的回复' }));
        expect(onReport).toHaveBeenCalledWith({ pid: hole.pid, cid: 81012 });
    });
});
