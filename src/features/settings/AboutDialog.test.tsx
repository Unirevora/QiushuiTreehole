// @vitest-environment jsdom
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { checkReleaseUpdate, latestDownload, projectUrl } from '../../lib/releaseUpdate';
import { AboutDialog } from './AboutDialog';
import { useReleaseUpdate } from './useReleaseUpdate';

const release = (version: string) => Response.json({ tag_name: 'qiushui-v' + version });

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
});

it('shares the automatic check and manual result with the sidebar across help topics', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(release('0.1.0')).mockResolvedValueOnce(release('999.0.0'));
    vi.stubGlobal('fetch', fetch);
    const sidebar = renderHook(useReleaseUpdate);
    render(<AboutDialog onClose={vi.fn()} />);
    await screen.findByText(/暂无更新/);
    expect(sidebar.result.current.updateAvailable).toBe(false);
    expect(fetch).toHaveBeenCalledOnce();
    const signature = screen.getByText('澹台枕流');
    expect(screen.getByText('登录')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: '搜索语法' }));
    expect(screen.getByText('未名湖 | 博雅塔')).toBeTruthy();
    expect(screen.getByText('#39403877')).toBeTruthy();
    expect(screen.getByText('澹台枕流')).toBe(signature);
    expect(screen.getByRole('link', { name: '项目源码' }).getAttribute('href')).toBe(projectUrl);
    expect(screen.getByRole('link', { name: '问题反馈' }).getAttribute('href')).toBe(`${projectUrl}/issues`);
    fireEvent.click(screen.getByRole('button', { name: '检查更新' }));
    expect((await screen.findByRole('link', { name: '安装更新' })).getAttribute('href')).toBe(latestDownload);
    expect(sidebar.result.current.updateAvailable).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('radio', { name: '使用说明' }));
    expect(screen.queryByText('#39403877')).toBeNull();
});

it('does not let a slower automatic result replace a manual check or its cache', async () => {
    let finish!: (response: Response) => void;
    const fetch = vi
        .fn()
        .mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)))
        .mockResolvedValueOnce(release('999.0.0'));
    vi.stubGlobal('fetch', fetch);
    const { result } = renderHook(useReleaseUpdate, { reactStrictMode: true });
    await act(async () => result.current.check());
    await act(async () => finish(release('0.1.0')));
    expect(result.current.state.version).toBe('999.0.0');
    expect((await checkReleaseUpdate(__APP_VERSION__)).version).toBe('999.0.0');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
});

it('aborts after the last subscriber leaves without starting a fallback request', async () => {
    let finish!: (response: Response) => void;
    const fetch = vi.fn().mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)));
    vi.stubGlobal('fetch', fetch);
    const sidebar = renderHook(useReleaseUpdate);
    const about = renderHook(useReleaseUpdate);
    const signal = fetch.mock.calls[0][1].signal;
    about.unmount();
    await Promise.resolve();
    expect(signal.aborted).toBe(false);
    sidebar.unmount();
    await Promise.resolve();
    expect(signal.aborted).toBe(true);
    await act(async () => finish(new Response(null, { status: 429 })));
    expect(fetch).toHaveBeenCalledOnce();
});

it('keeps the sidebar in sync after a failed manual check and allows a retry', async () => {
    const fetch = vi
        .fn()
        .mockResolvedValueOnce(release('999.0.0'))
        .mockRejectedValueOnce(new Error('offline'))
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(release('0.1.0'));
    vi.stubGlobal('fetch', fetch);
    const sidebar = renderHook(useReleaseUpdate);
    render(<AboutDialog onClose={vi.fn()} />);
    await screen.findByText(/新版本 v999/);
    const check = screen.getByRole('button', { name: '检查更新' });
    fireEvent.click(check);
    expect(sidebar.result.current.updateAvailable).toBe(false);
    expect((await screen.findByRole('link', { name: '下载最新版' })).getAttribute('href')).toBe(
        latestDownload,
    );
    expect(sidebar.result.current.state.status).toBe('failed');
    expect((await checkReleaseUpdate(__APP_VERSION__)).version).toBe('999.0.0');
    fireEvent.click(check);
    await screen.findByText(/暂无更新/);
    expect(sidebar.result.current.updateAvailable).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(4);
});
