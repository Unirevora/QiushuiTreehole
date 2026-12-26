// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SettingsDialog } from './SettingsDialog';
import { PreferenceNavigation } from './preferencePages';

function openPreference(save: () => Promise<boolean>) {
    const navigate = vi.fn();
    const close = vi.fn();
    render(
        <PreferenceNavigation.Provider
            value={{ page: 'background', navigate, previousHeight: { current: undefined } }}
        >
            <SettingsDialog
                title="背景与动效"
                titleId="background"
                closeLabel="关闭"
                onClose={close}
                saveActions={{ onSave: save }}
            >
                草稿
            </SettingsDialog>
        </PreferenceNavigation.Provider>,
    );
    return { close, navigate };
}

it('uses one trigger for the title and arrow, and leaves the draft open on a failed save', async () => {
    const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { navigate, close } = openPreference(save);
    const title = screen.getByText('背景与动效');
    const trigger = screen.getByRole('button', { name: '背景与动效，切换偏好' });
    expect(trigger.contains(title)).toBe(true);
    fireEvent.click(title);
    expect(screen.getAllByRole('option')).toHaveLength(6);
    const select = async () =>
        act(async () => {
            fireEvent.click(screen.getByRole('option', { name: '外观与配色' }));
        });
    await select();
    expect(screen.getByRole('alert').textContent).toContain('未能保存偏好');
    expect(close).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    await select();
    expect(close).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('theme');
});

it('keeps the preference window open if local storage rejects a backdrop save', () => {
    const { close, navigate } = openPreference(() => {
        throw new Error('Storage unavailable');
    });
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(close).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
});

it('allows keyboard navigation and Escape cancels only the listbox', () => {
    const { navigate, close } = openPreference(vi.fn());
    const trigger = screen.getByRole('button', { name: /切换偏好/ });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('option', { name: '关于' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(trigger);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(close).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
});

it('closes clean pages without a write and requires an explicit save for destructive drafts', () => {
    const close = vi.fn();
    const save = vi.fn();
    const content = (dirty: boolean) => (
        <PreferenceNavigation
            value={{ page: 'background', navigate: vi.fn(), previousHeight: { current: undefined } }}
        >
            <SettingsDialog
                title="背景与动效"
                titleId="background"
                closeLabel="关闭"
                onClose={close}
                saveActions={{ onSave: save, dirty, requireExplicitSave: dirty }}
            >
                预览
            </SettingsDialog>
        </PreferenceNavigation>
    );
    const view = render(content(false));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog);
    expect(close).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
    view.rerender(content(true));
    expect(screen.getByRole('button', { name: /切换偏好/ }).hasAttribute('disabled')).toBe(true);
    expect(dialog.hasAttribute('data-dirty')).toBe(true);
    expect(screen.getByRole('heading').textContent).toBe('背景与动效');
    fireEvent.click(dialog);
    expect(close).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('保存'));
    expect(save).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledTimes(2);
});
