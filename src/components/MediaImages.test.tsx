// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCommentImage, fetchHoleImage } from '../api';
import { ManualImageLoading, MediaImages, PostImage } from './MediaImages';
import { mockHoles, commentsForHole } from '../mock';
import { demoImage } from '../api/demoImages';

vi.mock('../api', () => ({
    fetchCommentImage: vi.fn(async () => 'blob:comment-image'),
    fetchHoleImage: vi.fn(async () => 'blob:post-image'),
}));

type ObserverCallback = (entries: IntersectionObserverEntry[]) => void;

let observers: { callback: ObserverCallback }[] = [];

beforeEach(() => {
    observers = [];
    class FakeIntersectionObserver {
        constructor(callback: ObserverCallback) {
            observers.push({ callback });
        }
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
            return [];
        }
    }
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    vi.mocked(fetchCommentImage).mockClear();
    vi.mocked(fetchHoleImage).mockClear();
});

afterEach(() => vi.unstubAllGlobals());

describe('MediaImages', () => {
    it('gates each image group and the legacy endpoint before requesting any data', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const onCard = vi.fn();
        render(
            <ManualImageLoading value>
                <article onClick={onCard}>
                    <MediaImages mediaIds="420,421" variant="comment" />
                    <PostImage pid={422} />
                </article>
            </ManualImageLoading>,
        );
        expect(fetchCommentImage).not.toHaveBeenCalled();
        expect(fetchHoleImage).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: '点击加载 2 张图片' }));
        expect(await screen.findByRole('button', { name: '评论配图 1' })).toBeTruthy();
        expect(fetchCommentImage).toHaveBeenCalledTimes(2);
        expect(fetchHoleImage).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: '点击加载 1 张图片' }));
        expect(await screen.findByRole('button', { name: '洞 422 的配图' })).toBeTruthy();
        expect(onCard).not.toHaveBeenCalled();
    });

    it('retries a failed on-demand download without opening the post', async () => {
        vi.mocked(fetchCommentImage).mockRejectedValueOnce(new Error('offline'));
        render(
            <ManualImageLoading value>
                <MediaImages mediaIds="423" variant="post" />
            </ManualImageLoading>,
        );
        fireEvent.click(screen.getByRole('button', { name: '点击加载 1 张图片' }));
        fireEvent.click(await screen.findByRole('button', { name: '图片加载失败，重试' }));
        expect(await screen.findByRole('button', { name: '树洞配图 1' })).toBeTruthy();
        expect(fetchCommentImage).toHaveBeenCalledTimes(2);
    });

    it('opens the full gallery from a single album cover in upload order', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        vi.stubGlobal('URL', { revokeObjectURL: vi.fn() });
        render(
            <div className="app-shell">
                <MediaImages variant="post" mediaIds="54,51,53,52" album />
            </div>,
        );
        const cover = await screen.findByRole('button', { name: '查看相册，共 4 张图片' });
        expect(vi.mocked(fetchCommentImage).mock.calls.map(([id]) => id)).toEqual([54, 51, 53]);
        expect(screen.getAllByRole('button')).toHaveLength(1);
        fireEvent.click(cover);
        const dialog = screen.getByRole('dialog');
        expect(dialog.closest('.app-shell')).toBe(cover.closest('.app-shell'));
        expect(screen.getByLabelText('关闭图片预览').classList.contains('glass-surface')).toBe(true);
        expect(screen.getByLabelText('图片工具').classList.contains('glass-surface')).toBe(true);
        for (const id of [54, 51, 53, 52]) {
            expect(fetchCommentImage).toHaveBeenLastCalledWith(id, expect.any(AbortSignal), true);
            fireEvent.keyDown(dialog, { key: 'ArrowRight' });
        }
        fireEvent.click(screen.getByLabelText('关闭图片预览'));
    });

    it('keeps the cover count stable and skips duplicate ids even while thumbnails are pending', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        let finish!: (url: string) => void;
        vi.mocked(fetchCommentImage)
            .mockResolvedValueOnce('blob:cover')
            .mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
        render(<MediaImages variant="post" mediaIds="501,501,502,503,504,505" album />);
        const cover = await screen.findByRole('button', { name: '查看相册，共 5 张图片' });
        expect(vi.mocked(fetchCommentImage).mock.calls.map(([id]) => id)).toEqual([501, 502, 503]);
        fireEvent.click(cover);
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
        expect(fetchCommentImage).toHaveBeenLastCalledWith(502, expect.any(AbortSignal), true);
        await act(async () => finish('blob:second'));
        expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('树洞配图 2');
    });

    it('fills missing album layers and keeps untouched pictures lazy', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        vi.mocked(fetchCommentImage).mockResolvedValueOnce('');
        render(<MediaImages variant="post" mediaIds="511,512,513,514,515" album />);
        const cover = await screen.findByRole('button', { name: '查看相册，共 5 张图片' });
        expect(cover.querySelector('.album-front')?.getAttribute('alt')).toBe('树洞配图 2');
        expect(vi.mocked(fetchCommentImage).mock.calls.map(([id]) => id)).toEqual([511, 512, 513, 514]);
        fireEvent.click(cover);
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
        expect(fetchCommentImage).toHaveBeenLastCalledWith(511, expect.any(AbortSignal), true);
    });

    it('allows automatic downloads to be retried if all thumbnails fail', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        vi.mocked(fetchCommentImage).mockRejectedValueOnce(new Error('offline'));
        render(<MediaImages variant="post" mediaIds="521" />);
        fireEvent.click(await screen.findByRole('button', { name: '图片加载失败，重试' }));
        expect(await screen.findByRole('button', { name: '树洞配图 1' })).toBeTruthy();
        expect(fetchCommentImage).toHaveBeenCalledTimes(2);
    });

    it('reuses decoded originals and discards a late response after switching pictures', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const revokeObjectURL = vi.fn();
        vi.stubGlobal('URL', { revokeObjectURL });
        const decode = vi.fn(async () => undefined);
        vi.stubGlobal(
            'Image',
            class {
                decode = decode;
            },
        );
        render(<MediaImages variant="post" mediaIds="531,532" />);
        const first = await screen.findByRole('button', { name: '树洞配图 1' });
        let finish!: (url: string) => void;
        vi.mocked(fetchCommentImage)
            .mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)))
            .mockResolvedValueOnce('blob:full-532');
        fireEvent.click(first);
        const signal = vi.mocked(fetchCommentImage).mock.lastCall?.[1];
        await act(async () => {
            fireEvent.click(screen.getByLabelText('下一张'));
        });
        expect(signal?.aborted).toBe(true);
        await act(async () => finish('blob:late'));
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:late');
        expect(screen.getByRole('img').getAttribute('src')).toBe('blob:full-532');
        fireEvent.click(screen.getByLabelText('关闭图片预览'));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: '树洞配图 2' }));
        });
        expect(screen.getByRole('img').getAttribute('src')).toBe('blob:full-532');
        expect(decode).toHaveBeenCalledTimes(1);
        expect(fetchCommentImage).toHaveBeenCalledTimes(4);
    });

    it('falls back to a thumbnail for deferred pictures and retries failed originals', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const revokeObjectURL = vi.fn();
        vi.stubGlobal('URL', { revokeObjectURL });
        vi.stubGlobal(
            'Image',
            class {
                async decode() {
                    throw new Error('invalid image');
                }
            },
        );
        render(<MediaImages variant="post" mediaIds="541,542,543,544,545" album />);
        fireEvent.click(await screen.findByRole('button', { name: '查看相册，共 5 张图片' }));
        const dialog = screen.getByRole('dialog');
        const next = () => fireEvent.keyDown(dialog, { key: 'ArrowRight' });
        next();
        next();
        vi.mocked(fetchCommentImage)
            .mockResolvedValueOnce('blob:corrupt')
            .mockResolvedValueOnce('blob:thumb-544');
        next();
        expect((await within(dialog).findByRole('img')).getAttribute('src')).toBe('blob:thumb-544');
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:corrupt');
        expect(fetchCommentImage).toHaveBeenLastCalledWith(544, expect.any(AbortSignal));
        vi.mocked(fetchCommentImage).mockResolvedValueOnce('').mockResolvedValueOnce('');
        next();
        const retry = await screen.findByRole('button', { name: '图片加载失败，重试' });
        vi.stubGlobal(
            'Image',
            class {
                async decode() {}
            },
        );
        vi.mocked(fetchCommentImage).mockResolvedValueOnce('blob:full-545');
        retry.focus();
        fireEvent.click(retry);
        expect(document.activeElement).toBe(screen.getByLabelText('关闭图片预览'));
        expect((await within(dialog).findByRole('img')).getAttribute('src')).toBe('blob:full-545');
        expect(fetchCommentImage).toHaveBeenLastCalledWith(545, expect.any(AbortSignal), true);
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
        expect(dialog.getAttribute('aria-label')).toBe('树洞配图 4');
    });

    it('keeps working single, mixed and comment galleries in the local feed', () => {
        const posts = mockHoles.filter((hole) => hole.type === 'image');
        const groups = posts.map((post) => post.media_ids?.split(',') ?? []);
        expect(groups.map((group) => group.length)).toEqual(expect.arrayContaining([1, 5]));
        const replies = posts.flatMap(commentsForHole).map((reply) => reply.media_ids?.split(',') ?? []);
        expect(replies.some((group) => group.length === 2)).toBe(true);
        for (const id of [...groups, ...replies].flat()) {
            expect(demoImage(Number(id))?.size).toBeGreaterThan(0);
        }
    });

    it.each([
        [4, [2, 2]],
        [5, [3, 2]],
        [7, [3, 2, 2]],
    ] as const)('balances %i thumbnails without a lone last tile', async (count, expected) => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const ids = Array.from({ length: count }, (_, i) => 100 + i).join(',');
        const { container } = render(<MediaImages mediaIds={ids} variant="post" />);
        const thumbnails = await screen.findAllByRole('button');
        expect(Array.from(container.querySelectorAll('.media-row'), (row) => row.children.length)).toEqual(
            expected,
        );
        expect(thumbnails.map((img) => img.getAttribute('alt'))).toEqual(
            Array.from({ length: count }, (_, i) => `树洞配图 ${i + 1}`),
        );
        for (const [i, ratio] of [0.1, 1.5, 5].entries()) {
            const img = thumbnails[i];
            Object.defineProperties(img, {
                naturalWidth: { value: ratio * 100 },
                naturalHeight: { value: 100 },
            });
            fireEvent.load(img);
            expect(img.parentElement?.style.getPropertyValue('--tile-ratio')).toBe(['0.7', '1.5', '1.8'][i]);
        }
    });

    it('zooms without modifiers and navigates within the current group only', async () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        vi.stubGlobal('URL', { revokeObjectURL: vi.fn() });
        render(
            <>
                <MediaImages mediaIds="31,32" variant="comment" />
                <MediaImages mediaIds="33" variant="post" />
            </>,
        );
        fireEvent.click(await screen.findByRole('button', { name: '评论配图 2' }));
        const dialog = screen.getByRole('dialog');
        expect(screen.getByLabelText('下一张').getAttribute('aria-disabled')).toBe('true');
        fireEvent.keyDown(dialog, { key: 'ArrowRight' });
        expect(screen.getByRole('img').getAttribute('alt')).toBe('评论配图 2');
        expect(fireEvent.wheel(dialog, { deltaY: -100 })).toBe(false);
        expect(screen.getByLabelText('使图片适应窗口').textContent).toBe('122%');
        fireEvent.click(screen.getByLabelText('上一张'));
        expect(screen.getByRole('img').getAttribute('alt')).toBe('评论配图 1');
        expect(screen.getByLabelText('使图片适应窗口').textContent).toBe('100%');
        fireEvent.click(screen.getByLabelText('放大图片'));
        expect(screen.getByLabelText('使图片适应窗口').textContent).toBe('125%');
        fireEvent.keyDown(dialog, { key: 'ArrowRight' });
        expect(screen.getByRole('img').getAttribute('alt')).toBe('评论配图 2');
        fireEvent.click(screen.getByLabelText('关闭图片预览'));
        fireEvent.click(screen.getByRole('button', { name: '树洞配图 1' }));
        expect(screen.queryByLabelText('下一张')).toBeNull();
        fireEvent.click(screen.getByLabelText('关闭图片预览'));
    });

    it('downloads thumbnails only once the list approaches the viewport', async () => {
        const { container } = render(<MediaImages mediaIds="11,12" variant="comment" />);

        expect(container.querySelectorAll('img')).toHaveLength(0);
        expect(fetchCommentImage).not.toHaveBeenCalled();

        await act(async () => {
            expect(observers).toHaveLength(1);
            for (const observer of observers) {
                observer.callback([
                    {
                        target: container.firstElementChild!,
                        isIntersecting: true,
                    } as IntersectionObserverEntry,
                ]);
            }
            await Promise.resolve();
        });

        expect(fetchCommentImage).toHaveBeenCalledTimes(2);
        expect(screen.getAllByRole('button')).toHaveLength(2);
        expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:comment-image');
    });

    it('renders nothing without media ids', () => {
        const { container } = render(<MediaImages variant="post" />);
        expect(container.firstChild).toBeNull();
    });
});
