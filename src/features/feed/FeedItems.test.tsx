// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { holeCache } from '../../api';
import { createBlockingFilter } from '../../lib/blockingWords';
import { createDiscussionCache } from '../../lib/discussionCache';
import type { Hole } from '../../types';
import { defaultBrowsing } from '../settings/useBrowsingPreferences';
import { FeedItems, type FeedItemsProps } from './FeedItems';

vi.mock('../../api', () => ({
    holeCache: { read: vi.fn(), write: vi.fn(), load: vi.fn() },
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
        bookmarkBusy: false,
        likingPids: new Set(),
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
        const current = { ...hole, pid: 1, text: '新正文' };
        const source = { ...hole, children_pid: 1, children: { ...current, text: '旧正文' } };
        vi.mocked(holeCache.read).mockReturnValue(current);
        render(<FeedItems {...items} visibleHoles={[source]} />);
        expect(holeCache.write).not.toHaveBeenCalled();
        expect(holeCache.load).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('新正文'));
        expect(items.actions.openHoleDetails).toHaveBeenCalledWith(1, source);
        expect(items.onOpenComments).not.toHaveBeenCalled();
    });
});
