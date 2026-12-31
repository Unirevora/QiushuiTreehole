// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Hole } from '../../types';
import * as api from '../../api';
import * as colors from '../../commentColors';
import { mockComments } from '../../mock';
import { CommentsPanel } from './CommentsPanel';
import { anonymousQuoteAuthors } from './quoteSource';
import { defaultBrowsing } from '../settings/useBrowsingPreferences';

// Exercise the real demo pagination without the artificial network delay.
vi.mock(import('../../api/demo'), async (original) => ({
    ...(await original()),
    waitForDemo: async () => {},
}));

const hole: Hole = {
    pid: 39403318,
    text: '出两张今晚的票',
    type: 'text',
    timestamp: Math.floor(Date.now() / 1000) - 3600,
    likenum: 3,
    reply: 2,
    is_follow: 0,
};

function renderPanel(thread = hole, preferences = defaultBrowsing.thread) {
    const handlers = {
        onClose: vi.fn(),
        onCommentPublished: vi.fn(),
        onBestAnswerSelected: vi.fn(),
        onNotice: vi.fn(),
        onReport: vi.fn(),
        onPid: vi.fn(),
    };
    const { container } = render(
        <CommentsPanel
            hole={thread}
            thread={preferences}
            displayMode="inline"
            identities={[]}
            {...handlers}
        />,
    );
    return { ...handlers, container };
}

describe('CommentsPanel', () => {
    it('opens confirmation without starting a reply when the owner selects an answer', async () => {
        const { onBestAnswerSelected } = renderPanel(
            { ...hole, pid: 39402510, kind: 1, islz: 1, reward_cost: 8 },
            { ...defaultBrowsing.thread, showActions: false },
        );
        const buttons = await screen.findAllByRole('button', { name: '设为最佳答案' });
        expect(buttons[0].getAttribute('aria-haspopup')).toBe('dialog');
        fireEvent.click(buttons[0]);
        expect(screen.getByRole('alertdialog').textContent).toContain('悬赏发放后不可更改');
        fireEvent.click(screen.getByRole('button', { name: '取消' }));
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        expect(screen.queryByRole('textbox', { name: /^回复 / })).toBeNull();
        expect(onBestAnswerSelected).not.toHaveBeenCalled();
    });

    it('uses the source comment id when two people share a display name', () => {
        const reply = {
            pid: hole.pid,
            timestamp: 1,
            text: '你好',
            name: '同名',
            exclusive_id_info: { exclusive_id: '同名' },
        };
        const author = anonymousQuoteAuthors([
            { ...reply, cid: 1, name_tag: 'Alice' },
            { ...reply, cid: 2, name_tag: 'Bob' },
        ]);
        const quote = { name_tag: '同名', text: '你好' };
        expect(author({ ...quote, cid: 1 })).toBe('Alice');
        expect(author({ ...quote, cid: 2 })).toBe('Bob');
        expect(author(quote)).toBe('洞友');
    });

    it('highlights the owner and shows the custom identity by default', async () => {
        renderPanel({ ...hole, pid: 39403877, reply: 3 });
        const reply = await screen.findByRole('button', { name: '回复 湖畔拾叶' });
        expect(reply.closest('article')?.classList.contains('is-thread-owner')).toBe(true);
        expect(screen.getByRole('button', { name: '举报 湖畔拾叶 的回复' })).toBeTruthy();
    });

    it('hides thread decorations without disabling owner filtering or click-to-reply', async () => {
        const { container } = renderPanel(
            { ...hole, pid: 39403877, reply: 3 },
            {
                ...defaultBrowsing.thread,
                highlightOwner: false,
                showNicknames: false,
                showActions: false,
            },
        );
        const author = await screen.findByRole('button', { name: '洞主' });
        expect(container.textContent).not.toContain('湖畔拾叶');
        expect(container.querySelector('.comment-actions')).toBeNull();
        expect(container.querySelector('.is-thread-owner')).toBeNull();
        fireEvent.click(screen.getByRole('switch', { name: '只看洞主' }));
        expect(container.querySelectorAll('.comment-row')).toHaveLength(1);
        fireEvent.click(author.closest('article')!);
        expect(screen.getByRole('textbox', { name: '回复 洞主' })).toBeTruthy();
    });
    it('lists the comments of the hole', async () => {
        renderPanel();

        expect(await screen.findByText('我这里刚好多一张同场票，可以一起从东门过去。')).toBeTruthy();
        expect(screen.getByRole('heading', { name: /树洞 #39403318/ })).toBeTruthy();
        expect(screen.getByText('蹲一个结束后的返图。')).toBeTruthy();
    });

    it('shows a successful reply alongside a failed first-page request', async () => {
        const read = vi.spyOn(api, 'fetchComments').mockRejectedValueOnce(new Error('读取失败'));
        const write = vi.spyOn(api, 'publishComment').mockResolvedValueOnce({
            pid: hole.pid,
            cid: 1,
            text: '我的新评论',
            timestamp: 1,
        });
        try {
            const { onCommentPublished } = renderPanel();
            await screen.findByText('读取失败');
            fireEvent.change(screen.getByRole('textbox'), { target: { value: '我的新评论' } });
            fireEvent.click(screen.getByRole('button', { name: '发布' }));
            await waitFor(() => expect(onCommentPublished).toHaveBeenCalledTimes(1));
            expect(screen.getByText('刚发布')).toBeTruthy();
            expect(screen.getByText('我的新评论')).toBeTruthy();
        } finally {
            read.mockRestore();
            write.mockRestore();
        }
    });

    it('filters the thread down to the hole owner', async () => {
        renderPanel();
        await screen.findByText('蹲一个结束后的返图。');

        const ownerFilter = screen.getByRole('switch', { name: '只看洞主' });
        fireEvent.click(ownerFilter);

        expect(ownerFilter.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('未闻洞主')).toBeTruthy();
        expect(screen.getByText('No replies from the author')).toBeTruthy();
    });

    it('reloads the thread newest first', async () => {
        const { container } = renderPanel();
        await screen.findByText('蹲一个结束后的返图。');

        fireEvent.click(screen.getByRole('radio', { name: '最新' }));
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

    it('locates the original of an older quote even when its author is filtered out', async () => {
        renderPanel({ ...hole, pid: 39403877, reply: 3 });
        const bob = await screen.findByRole('button', { name: /^Bob$/ });
        fireEvent.click(bob);
        expect(screen.queryByRole('button', { name: /^Alice$/ })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: '定位到 Alice 的原评论' }));
        expect(document.activeElement?.getAttribute('data-cid')).toBe('81001');
        expect(document.activeElement?.classList.contains('is-located')).toBe(true);
        expect(bob.getAttribute('aria-pressed')).toBe('false');
    });

    it('loads the page containing the original when the quote body is clicked', async () => {
        const pid = 42000007;
        const originalText = '第二页里的原评论';
        mockComments[pid] = [
            { pid, cid: 1, name: 'Alice', text: originalText, timestamp: 1 },
            ...Array.from({ length: 14 }, (_, index) => ({
                pid,
                cid: index + 2,
                name: 'Carol',
                text: '其他评论',
                timestamp: index + 2,
            })),
            {
                pid,
                cid: 16,
                name: 'Bob',
                text: '引用测试',
                quote: { cid: 1, name_tag: 'Alice', text: originalText },
                timestamp: 16,
            },
        ];
        try {
            renderPanel({ ...hole, pid, reply: 16 });
            fireEvent.click(screen.getByRole('radio', { name: '最新' }));
            const quotedText = await screen.findByText(originalText);
            expect(screen.queryByRole('button', { name: /^Alice$/ })).toBeNull();
            fireEvent.click(quotedText);
            await waitFor(() => expect(document.activeElement?.getAttribute('data-cid')).toBe('1'));
        } finally {
            delete mockComments[pid];
        }
    });

    it('does not jump to an ambiguous legacy quote across comment pages', async () => {
        const pid = 42000008;
        const repeatedText = '相同的回复';
        mockComments[pid] = Array.from({ length: 32 }, (_, index) => ({
            pid,
            cid: index + 1,
            name: index === 0 || index === 29 ? 'Alice' : 'Bob',
            text: index === 0 || index === 29 ? repeatedText : '其他评论',
            quote: index === 31 ? { name_tag: 'Alice', text: repeatedText } : undefined,
            timestamp: index + 1,
        }));
        try {
            const { onNotice, container } = renderPanel({ ...hole, pid, reply: 32 });
            fireEvent.click(screen.getByRole('radio', { name: '最新' }));
            fireEvent.click(await screen.findByRole('button', { name: '定位到 Alice 的原评论' }));
            await waitFor(() => expect(onNotice).toHaveBeenCalledWith('未找到这条引用的原评论'));
            expect(container.querySelector('.is-located')).toBeNull();
        } finally {
            delete mockComments[pid];
        }
    });
});

it('does not expose an unloaded quoted nickname when nicknames are hidden', () => {
    const author = anonymousQuoteAuthors([]);
    expect(author({ cid: 99, name_tag: '未加载的昵称', text: '原文' })).toBe('洞友');
});

it('re-renders only the affected row when a reply is selected', async () => {
    const pid = 42000009;
    const color = vi.spyOn(colors, 'commentColorIndex');
    mockComments[pid] = Array.from({ length: 15 }, (_, index) => ({
        pid,
        cid: index + 1,
        text: 'fixture',
        name: 'Author' + index,
        timestamp: 1,
    }));
    try {
        renderPanel({ ...hole, pid, reply: 15 });
        const reply = await screen.findByRole('button', { name: '回复 Author7' });
        color.mockClear();
        fireEvent.click(reply);
        expect(reply.getAttribute('aria-pressed')).toBe('true');
        expect(color.mock.calls.map(([name]) => name)).toEqual(['Author7']);
    } finally {
        color.mockRestore();
        delete mockComments[pid];
    }
});

it('renders only new rows when paging and lets earlier quotes find a newly loaded source', async () => {
    const pid = 42000010;
    const color = vi.spyOn(colors, 'commentColorIndex');
    mockComments[pid] = Array.from({ length: 16 }, (_, i) => ({
        pid,
        cid: i + 1,
        name: 'Author' + i,
        text: 'fixture ' + i,
        timestamp: i + 1,
        quote: i === 0 ? { cid: 16, name_tag: 'Author15', text: 'fixture 15' } : undefined,
    }));
    try {
        const { container } = renderPanel({ ...hole, pid, reply: 16 });
        const more = await screen.findByText('查看更多评论');
        color.mockClear();
        fireEvent.click(more);
        await waitFor(() => expect(container.querySelectorAll('.comment-row')).toHaveLength(16));
        expect(color.mock.calls.map(([name]) => name)).toEqual(['Author15']);
        fireEvent.click(screen.getByRole('button', { name: '定位到 Author15 的原评论' }));
        expect(document.activeElement?.getAttribute('data-cid')).toBe('16');
    } finally {
        color.mockRestore();
        delete mockComments[pid];
    }
});
