// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fetchComments, holeCache, setBestAnswer } from '../../api';
import { FeedSection } from '../../app/FeedSection';
import { useBlockingWords } from '../../app/useBlockingWords';
import { ManualImageLoading } from '../../components/MediaImages';
import { parseQuery } from '../../search';
import { MobileLayout } from '../../lib/useMediaQuery';
import { createBlockingFilter } from '../../lib/blockingWords';
import { createDiscussionCache } from '../../lib/discussionCache';
import type { Hole } from '../../types';
import { defaultBrowsing } from '../settings/useBrowsingPreferences';
import { FeedItems, type FeedItemsProps } from './FeedItems';

vi.mock('../../api', () => ({
    holeCache: { read: vi.fn(), write: vi.fn(), load: vi.fn() },
    fetchBlockingWords: vi.fn(async () => []),
    fetchComments: vi.fn(),
    setBestAnswer: vi.fn(),
}));

const hole: Hole = { pid: 3, text: '帖子', timestamp: 10, type: 'text', reply: 0, likenum: 0, is_follow: 0 };
const group = { id: 1, bookmark_name: '课程' };

function props(): FeedItemsProps {
    return {
        actions: {
            setBookmarkMenuPid: vi.fn(),
            setCopyMenuPid: vi.fn(),
            copyHole: vi.fn(),
            copyPid: vi.fn(),
            changeBookmark: vi.fn(),
            togglePraiseFor: vi.fn(),
            openHoleDetails: vi.fn(),
        },
        visibleHoles: [hole],
        browsing: defaultBrowsing,
        bookmarkMenuPid: null,
        copyMenuPid: null,
        bookmarkGroups: [group],
        isBookmarking: () => false,
        isLiking: () => false,
        commentViewMode: 'modal',
        expandedCommentPids: new Set(),
        postingIdentities: [],
        discussionCache: createDiscussionCache(),
        highlightTerms: [],
        blocking: createBlockingFilter([], 'hide'),
        onOpenComments: vi.fn(),
        onCloseInlineComments: vi.fn(),
        onUpdateHole: vi.fn(),
        onNotice: vi.fn(),
        onReport: vi.fn(),
    };
}

describe('FeedItems', () => {
    it('keeps direct phone actions and moves folder, copy and report into one menu', () => {
        const items = props();
        const view = (menu: 'more' | 'folder' | null) => (
            <MobileLayout value>
                <FeedItems
                    {...items}
                    copyMenuPid={menu === 'more' ? hole.pid : null}
                    bookmarkMenuPid={menu === 'folder' ? hole.pid : null}
                />
            </MobileLayout>
        );
        const { container, rerender } = render(view(null));
        expect(container.querySelectorAll('.hole-actions button')).toHaveLength(4);
        expect(screen.queryByLabelText('举报帖子')).toBeNull();
        fireEvent.click(screen.getByLabelText('收藏'));
        expect(items.actions.changeBookmark).toHaveBeenCalledWith(hole, undefined);
        fireEvent.click(screen.getByLabelText('更多操作'));
        expect(items.actions.setCopyMenuPid).toHaveBeenCalledOnce();
        rerender(view('more'));
        fireEvent.click(screen.getByText('正文和评论'));
        expect(items.actions.copyHole).toHaveBeenCalledWith(hole, true);
        fireEvent.click(screen.getByText('举报帖子'));
        expect(items.onReport).toHaveBeenCalledWith({ pid: hole.pid });
        fireEvent.click(screen.getByText('选择收藏夹'));
        expect(items.actions.setBookmarkMenuPid).toHaveBeenCalledWith(expect.any(Function));
        rerender(view('folder'));
        expect(screen.getByLabelText('更多操作').getAttribute('aria-expanded')).toBe('true');
        expect(screen.getByText('新建收藏夹')).toBeTruthy();
        expect(items.onOpenComments).not.toHaveBeenCalled();
    });

    it('leaves the floating navigation clear when placing a phone menu', () => {
        const { container, rerender } = render(
            <div className="feed-viewport" style={{ scrollPaddingBottom: '82px' }}>
                <FeedItems {...props()} />
            </div>,
        );
        const feed = container.firstElementChild!;
        const anchor = container.querySelector('.copy-anchor')!;
        vi.spyOn(feed, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 390, 420));
        vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(new DOMRect(300, 220, 40, 40));
        rerender(
            <div className="feed-viewport" style={{ scrollPaddingBottom: '82px' }}>
                <FeedItems {...props()} copyMenuPid={hole.pid} />
            </div>,
        );
        expect(screen.getByRole('menu').style.maxHeight).toBe('162px');
    });

    it('updates only the pending card when bookmarking in a long feed', () => {
        const items = props();
        items.visibleHoles = Array.from({ length: 40 }, (_, i) => ({ ...hole, pid: i + 1 }));
        const match = vi.spyOn(items.blocking, 'match');
        const { rerender } = render(<FeedItems {...items} />);
        match.mockClear();
        rerender(<FeedItems {...items} isBookmarking={(pid) => pid === 20} />);
        expect(match).toHaveBeenCalledExactlyOnceWith(items.visibleHoles[19]);
        const buttons = screen.getAllByLabelText('收藏') as HTMLButtonElement[];
        expect(buttons.filter((button) => button.disabled)).toEqual([buttons[19]]);
    });

    it.each(['bookmark', 'copy'] as const)('keeps an open %s menu inside the feed on scroll', (name) => {
        const items = props();
        const view = (open: boolean) => (
            <div className="feed-viewport">
                <FeedItems
                    {...items}
                    bookmarkMenuPid={open && name === 'bookmark' ? hole.pid : null}
                    copyMenuPid={open && name === 'copy' ? hole.pid : null}
                />
            </div>
        );
        const { container, rerender } = render(view(false));
        const viewport = container.firstElementChild!;
        const anchor = container.querySelector(`.${name}-anchor`)!;
        const bounds = (top: number, height: number) => new DOMRect(0, top, 390, height);
        vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue(bounds(100, 680));
        const position = vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(bounds(740, 25));
        rerender(view(true));
        const menu = screen.getByRole('menu');
        expect(menu.hasAttribute('data-above')).toBe(true);
        position.mockReturnValue(bounds(130, 25));
        fireEvent.scroll(viewport);
        expect(menu.hasAttribute('data-above')).toBe(false);
        rerender(view(false));
        position.mockClear();
        fireEvent.scroll(viewport);
        expect(position).not.toHaveBeenCalled();
    });

    it('keeps a group name but disables creation until another post finishes moving', () => {
        const items = { ...props(), bookmarkMenuPid: hole.pid };
        const { rerender } = render(<FeedItems {...items} />);
        fireEvent.click(screen.getByText('新建收藏夹'));
        const input = screen.getByPlaceholderText('收藏夹名称') as HTMLInputElement;
        fireEvent.change(input, { target: { value: '新建分组' } });
        rerender(<FeedItems {...items} isBookmarking={(pid) => pid === undefined || pid === 9} />);
        expect((screen.getByText('创建') as HTMLButtonElement).disabled).toBe(true);
        fireEvent.submit(input.form!);
        expect(input.value).toBe('新建分组');
        expect(items.actions.changeBookmark).not.toHaveBeenCalled();
        rerender(<FeedItems {...items} />);
        fireEvent.click(screen.getByText('创建'));
        expect(items.actions.changeBookmark).toHaveBeenCalledWith(hole, '新建分组');
    });

    it('hides a mounted stale quote only after its bounty answer has been accepted', async () => {
        localStorage.setItem('qiushui-treehole-content-filter', '{"hideCompletedBounties":true}');
        const bounty: Hole = { ...hole, pid: 42, kind: 1, islz: 1, reply: 1, text: '求助' };
        const source = { ...hole, children_pid: bounty.pid, children: bounty };
        vi.mocked(holeCache.read).mockReturnValue(bounty);
        vi.mocked(fetchComments).mockResolvedValueOnce({
            items: [{ pid: bounty.pid, cid: 5, timestamp: 1, is_lz: 0, text: '解答' }],
            total: 1,
            lastPage: 1,
        });
        let accept!: () => void;
        vi.mocked(setBestAnswer).mockReturnValueOnce(
            new Promise<void>((resolve) => {
                accept = resolve;
            }),
        );
        const items = props();
        function Feed() {
            const { blocking } = useBlockingWords(items.onNotice);
            return (
                <FeedItems
                    {...items}
                    blocking={blocking}
                    commentViewMode="inline"
                    expandedCommentPids={new Set([bounty.pid])}
                    visibleHoles={[source, bounty].filter((item) => !blocking.hides(item))}
                />
            );
        }
        render(<Feed />);
        fireEvent.click(await screen.findByRole('button', { name: '设为最佳答案' }));
        fireEvent.click(screen.getByRole('button', { name: '确认采纳' }));
        expect(screen.getAllByText('求助')).toHaveLength(2);
        await act(async () => accept());
        expect(screen.queryByText('求助')).toBeNull();
        expect(screen.getByText('帖子')).toBeTruthy();
        expect(items.onUpdateHole).toHaveBeenCalledWith(42, expect.any(Function));
    });

    it('continues automatic loading when a whole page is filtered', () => {
        const items = {
            ...props(),
            visibleHoles: [],
            holes: [hole],
            mode: 'latest' as const,
            identitiesError: '',
            activeQuery: parseQuery('-:帖子'),
            hasMore: true,
            pending: false,
            feedError: '',
            isSearching: true,
            feedSentinelRef: { current: null },
            onRetry: vi.fn(),
        };
        const { rerender } = render(<FeedSection {...items} />);
        expect(items.feedSentinelRef.current).toBe(screen.getByText('正在继续查找'));
        rerender(<FeedSection {...items} hasMore={false} />);
        expect(items.feedSentinelRef.current).toBeNull();
        expect(screen.getByText('寻而未见')).toBeTruthy();
    });

    it('supports full posts and button-only comments while preserving links and actions', () => {
        const items = props();
        const { rerender, container } = render(
            <FeedItems
                {...items}
                browsing={{ ...defaultBrowsing, collapsedLines: 'full', openCommentsOnCardClick: false }}
            />,
        );
        expect(container.querySelector('.expandable-rich-text')).toBeNull();
        fireEvent.click(screen.getByText('帖子'));
        expect(items.onOpenComments).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('评论'));
        expect(items.onOpenComments).toHaveBeenCalledExactlyOnceWith(hole);
        rerender(<FeedItems {...items} browsing={{ ...defaultBrowsing, collapsedLines: 4 }} />);
        expect(
            screen
                .getByText('帖子')
                .closest<HTMLElement>('.hole-text')
                ?.style.getPropertyValue('--collapsed-lines'),
        ).toBe('4');
        fireEvent.click(screen.getByText('帖子'));
        expect(items.onOpenComments).toHaveBeenCalledTimes(2);
    });

    it('routes direct, existing and new bookmark destinations without opening the discussion', () => {
        const items = props();
        const { rerender } = render(<FeedItems {...items} />);
        fireEvent.click(screen.getByLabelText('收藏'));
        rerender(<FeedItems {...items} bookmarkMenuPid={hole.pid} />);
        fireEvent.click(screen.getByText(group.bookmark_name));
        fireEvent.click(screen.getByText('新建收藏夹'));
        fireEvent.change(screen.getByPlaceholderText('收藏夹名称'), { target: { value: '  学习  ' } });
        fireEvent.click(screen.getByText('创建'));
        expect(vi.mocked(items.actions.changeBookmark).mock.calls).toEqual([
            [hole, undefined],
            [hole, group],
            [hole, '学习'],
        ]);
        expect(items.onOpenComments).not.toHaveBeenCalled();
    });

    it('keeps closed cards memoized when bookmark groups and posting identities arrive', () => {
        const items = props();
        const match = vi.spyOn(items.blocking, 'match');
        const { rerender } = render(<FeedItems {...items} />);
        match.mockClear();
        rerender(
            <FeedItems
                {...items}
                bookmarkGroups={[]}
                postingIdentities={[{ id: 1, exclusive_id: '昵称' }]}
            />,
        );
        expect(match).not.toHaveBeenCalled();
    });

    it('opens the cached reference and never replaces it with an embedded older copy', () => {
        const items = props();
        const current = { ...hole, pid: 1, text: '新正文', type: 'image' as const, media_ids: '40,41' };
        const source = { ...hole, children_pid: 1, children: { ...current, text: '旧正文' } };
        vi.mocked(holeCache.read).mockReturnValue(current);
        render(
            <ManualImageLoading value>
                <FeedItems {...items} visibleHoles={[source]} />
            </ManualImageLoading>,
        );
        expect(screen.getByRole('button', { name: '点击加载 2 张图片' })).toBeTruthy();
        expect(holeCache.write).not.toHaveBeenCalled();
        expect(holeCache.load).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('新正文'));
        expect(items.actions.openHoleDetails).toHaveBeenCalledWith(1, source);
        expect(items.onOpenComments).not.toHaveBeenCalled();
    });
});
