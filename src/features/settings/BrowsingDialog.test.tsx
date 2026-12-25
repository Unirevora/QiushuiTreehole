// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { BrowsingDialog } from './BrowsingDialog';
import { defaultBrowsing, readBrowsingPreferences, useBrowsingPreferences } from './useBrowsingPreferences';

function Preview({ toggle }: { toggle: () => void }) {
    const browsing = useBrowsingPreferences('modal', toggle);
    return (
        <>
            <button onClick={browsing.show}>打开</button>
            {browsing.open && <BrowsingDialog {...browsing} />}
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
    click('保存');
    expect(readBrowsingPreferences()).toEqual({
        imageLayout: 'album',
        showTags: false,
        showBackToTop: false,
    });
    expect(toggle).toHaveBeenCalledOnce();
    click('打开');
    click('恢复默认');
    click('保存');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
});

it('falls back to the original feed for malformed stored preferences', () => {
    localStorage.setItem('qiushui-treehole-browsing', '{');
    expect(readBrowsingPreferences()).toEqual(defaultBrowsing);
});
