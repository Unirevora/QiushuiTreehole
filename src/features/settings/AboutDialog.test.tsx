// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { projectUrl } from '../../lib/releaseUpdate';
import { AboutDialog } from './AboutDialog';

const check = vi.fn();
vi.mock('./useReleaseUpdate', () => ({
    useReleaseUpdate: () => ({ state: { status: 'ready', version: '1.1.19' }, check }),
}));

it('keeps project actions and identity available when switching help topics', () => {
    render(<AboutDialog onClose={vi.fn()} />);
    const signature = screen.getByText('澹台枕流');
    expect(screen.getByText('登录')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: '搜索语法' }));
    expect(screen.getByText('未名湖 | 博雅塔')).toBeTruthy();
    expect(screen.getByText('#39403877')).toBeTruthy();
    expect(screen.getByText('澹台枕流')).toBe(signature);
    expect(screen.getByRole('link', { name: '项目源码' }).getAttribute('href')).toBe(projectUrl);
    expect(screen.getByRole('link', { name: '问题反馈' }).getAttribute('href')).toBe(`${projectUrl}/issues`);
    fireEvent.click(screen.getByRole('button', { name: '检查更新' }));
    expect(check).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('radio', { name: '使用说明' }));
    expect(screen.queryByText('#39403877')).toBeNull();
});
