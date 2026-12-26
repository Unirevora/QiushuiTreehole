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
    click('在树洞下展开评论');
    click('取消');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
    expect(toggle).not.toHaveBeenCalled();
    click('打开');
    click('相册');
    click('在树洞下展开评论');
    click('显示树洞标签');
    click('显示「回到顶部」按钮');
    click('洞主回复高亮');
    click('个性昵称');
    click('回复与举报按钮');
    click('保存');
    expect(readBrowsingPreferences()).toEqual({
        imageLayout: 'album',
        showTags: false,
        showBackToTop: false,
        thread: { highlightOwner: false, showNicknames: false, showActions: false },
    });
    expect(toggle).toHaveBeenCalledOnce();
    expect(toggle).toHaveBeenCalledWith('inline');
    click('打开');
    click('恢复默认');
    click('保存');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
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
    click('在树洞下展开评论');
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
