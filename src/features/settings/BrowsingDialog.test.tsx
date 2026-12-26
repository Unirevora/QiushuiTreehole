// @vitest-environment jsdom
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { BrowsingDialog } from './BrowsingDialog';
import { defaultBrowsing, readBrowsingPreferences, useBrowsingPreferences } from './useBrowsingPreferences';

function Preview({ toggle }: { toggle: () => void }) {
    const [open, setOpen] = useState(false);
    const browsing = useBrowsingPreferences('modal', toggle);
    return (
        <>
            <button onClick={() => setOpen(true)}>打开</button>
            {open && <BrowsingDialog {...browsing} close={() => setOpen(false)} />}
        </>
    );
}

it('keeps browsing changes local until save and uses the existing comment switch', () => {
    const toggle = vi.fn();
    render(<Preview toggle={toggle} />);
    const click = (text: string) => fireEvent.click(screen.getByText(text));
    click('打开');
    click('相册');
    click('行内展开');
    expect(screen.getByRole('radio', { name: '行内展开', checked: true })).toBeTruthy();
    click('取消');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
    expect(toggle).not.toHaveBeenCalled();
    click('打开');
    click('相册');
    click('行内展开');
    click('记住上次');
    click('紧凑');
    click('12 行');
    click('显示首页发帖框');
    click('点击正文打开评论');
    click('点击后加载图片');
    click('显示树洞标签');
    click('显示「回到顶部」按钮');
    click('洞主回复高亮');
    click('个性昵称');
    click('回复与举报按钮');
    click('保存');
    expect(readBrowsingPreferences()).toEqual({
        imageLayout: 'album',
        density: 'compact',
        collapsedLines: 12,
        showComposer: false,
        openCommentsOnCardClick: false,
        manualImages: true,
        showTags: false,
        showBackToTop: false,
        thread: { defaultSort: 'last', highlightOwner: false, showNicknames: false, showActions: false },
    });
    expect(toggle).toHaveBeenCalledOnce();
    expect(toggle).toHaveBeenCalledWith('inline');
    click('打开');
    click('恢复默认');
    expect(readBrowsingPreferences().imageLayout).toBe('album');
    click('取消');
    expect(readBrowsingPreferences().density).toBe('compact');
    click('打开');
    click('恢复默认');
    click('保存');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
});

it('shows settings directly without a preview or a pagination control', () => {
    render(<Preview toggle={vi.fn()} />);
    fireEvent.click(screen.getByText('打开'));
    expect(screen.getByText('首页信息流')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByText('加载下一页')).toBeNull();
});

it('keeps an unchanged page clean after reversing draft changes', () => {
    render(<Preview toggle={vi.fn()} />);
    const click = (text: string) => fireEvent.click(screen.getByText(text));
    click('打开');
    click('全文');
    expect(screen.getByRole('dialog').hasAttribute('data-dirty')).toBe(true);
    click('8 行');
    expect(screen.getByRole('dialog').hasAttribute('data-dirty')).toBe(false);
    click('保存');
    expect(localStorage.getItem('qiushui-treehole-browsing')).toBeNull();
});

it('falls back to the original feed for malformed stored preferences', () => {
    localStorage.setItem('qiushui-treehole-browsing', '{');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
});

it('keeps the previous layout and editable draft if saving the comment mode fails', () => {
    const toggle = vi.fn().mockImplementationOnce(() => {
        throw new Error('Storage disabled');
    });
    render(<Preview toggle={toggle} />);
    const click = (text: string) => fireEvent.click(screen.getByText(text));
    click('打开');
    click('相册');
    click('行内展开');
    click('保存');
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(localStorage.getItem('qiushui-treehole-browsing')).toBeNull();
    click('保存');
    expect(readBrowsingPreferences().imageLayout).toBe('album');
    expect(toggle).toHaveBeenCalledTimes(2);
});

it('keeps existing feed choices when adding thread preferences', () => {
    localStorage.setItem('qiushui-treehole-browsing', '{"imageLayout":"album","showTags":false}');
    expect(readBrowsingPreferences()).toEqual({ ...defaultBrowsing, imageLayout: 'album', showTags: false });
});

it('validates the density, fold threshold, ordering and data-saving options', () => {
    localStorage.setItem(
        'qiushui-treehole-browsing',
        JSON.stringify({
            density: 'other',
            collapsedLines: 0,
            manualImages: 'false',
            thread: { defaultSort: 'bad' },
        }),
    );
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
});
