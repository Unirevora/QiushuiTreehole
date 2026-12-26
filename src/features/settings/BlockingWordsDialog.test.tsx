// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { BlockingStatus } from '../../app/useBlockingWords';
import { createBlockingFilter, defaultFilterOptions } from '../../lib/blockingWords';
import type { Hole } from '../../types';
import { BlockingWordsDialog } from './BlockingWordsDialog';
import { PreferenceNavigation } from './preferencePages';

function openFilter(status: BlockingStatus = 'ready') {
    const onSave = vi.fn(async () => true);
    const onClose = vi.fn();
    const onRetry = vi.fn();
    const tags = [{ id: 10, children: [{ id: 3, name: '课程' }] }];
    const holes = [
        { pid: 1, text: '未名湖', kind: 1, has_reward_good: 1 },
        { pid: 2, text: '讲座', tag: '课程' },
    ] as Hole[];
    const content = (state: BlockingStatus) => (
        <PreferenceNavigation
            value={{ page: 'blocking', navigate: vi.fn(), previousHeight: { current: undefined } }}
        >
            <BlockingWordsDialog
                blocking={createBlockingFilter(state === 'ready' ? ['未名湖'] : [], 'collapse')}
                status={state}
                onRetry={onRetry}
                holes={holes}
                tags={tags}
                busy={false}
                onClose={onClose}
                onSave={onSave}
            />
        </PreferenceNavigation>
    );
    const { rerender } = render(content(status));
    return { onSave, onClose, onRetry, loaded: () => rerender(content('ready')) };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const save = () =>
    act(async () => {
        click('保存');
    });

it('saves pending words along with the existing word list and selected mode', async () => {
    const { onSave } = openFilter();
    fireEvent.change(screen.getByRole('textbox', { name: '新的屏蔽词' }), {
        target: { value: ' 未名湖 | 晚霞 | ' },
    });
    fireEvent.click(screen.getByRole('radio', { name: '彻底隐藏' }));
    await save();
    expect(onSave).toHaveBeenCalledWith(['未名湖', '晚霞'], 'hide', defaultFilterOptions, false);
});

it('gives duplicate feedback, searches only the draft and counts each loaded post once', async () => {
    const { onSave } = openFilter();
    expect(screen.getByRole('heading', { name: '屏蔽词' })).toBeTruthy();
    expect(screen.queryByRole('searchbox')).toBeNull();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'AI,未名湖\nＡＩ，考试｜新词' } });
    expect(screen.getByText('已忽略 2 个重复词')).toBeTruthy();
    click('添加');
    click('查找');
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ａｉ' } });
    expect(screen.queryByText('未名湖')).toBeNull();
    expect(screen.getByText('AI')).toBeTruthy();
    click('返回添加');
    expect(screen.getByRole('textbox', { name: '新的屏蔽词' })).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: '隐藏已完成悬赏' }));
    expect(screen.getByText(/已加载 2 条，当前规则命中 1 条/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /按标签隐藏/ }));
    fireEvent.click(screen.getByRole('option', { name: '课程' }));
    expect(screen.getByText(/已加载 2 条，当前规则命中 2 条/)).toBeTruthy();
    await save();
    expect(onSave).toHaveBeenCalledWith(
        ['未名湖', 'AI', '考试', '新词'],
        'collapse',
        {
            ...defaultFilterOptions,
            hiddenTags: [{ id: 3, tag_name: '课程' }],
            hideCompletedBounties: true,
        },
        false,
    );
});

it('requires a separate confirmation and explicit save even when deleting the last word', async () => {
    const { onSave, onClose } = openFilter();
    click('清空词表');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByText('取消'));
    expect(screen.getByText('未名湖')).toBeTruthy();
    click('删除屏蔽词 未名湖');
    await act(async () => {
        click('确认清空');
    });
    expect(screen.getByText(/已在草稿中清空/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /切换偏好/ }).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('dialog'));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await save();
    expect(onSave).toHaveBeenCalledWith([], 'collapse', defaultFilterOptions, true);
});

it('keeps the original list on reset and writes nothing when canceled', () => {
    const { onSave, onClose } = openFilter();
    fireEvent.click(screen.getByRole('switch', { name: '隐藏纯图片' }));
    click('恢复默认');
    expect(screen.getByText('未名湖')).toBeTruthy();
    expect(screen.getByRole('switch', { name: '隐藏纯图片' }).getAttribute('aria-checked')).toBe('false');
    click('取消');
    expect(onClose).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
});

it('hides the editor until retry succeeds and keeps local edits when the list arrives', async () => {
    const { onSave, onRetry, loaded } = openFilter('failed');
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: '隐藏纯图片' }));
    click('重试');
    expect(onRetry).toHaveBeenCalledOnce();
    loaded();
    await save();
    expect(onSave).toHaveBeenCalledWith(
        ['未名湖'],
        'collapse',
        { ...defaultFilterOptions, hideImageOnly: true },
        false,
    );
});
