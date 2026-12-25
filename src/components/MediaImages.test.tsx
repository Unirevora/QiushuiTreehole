// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCommentImage, fetchHoleImage } from '../api';
import { MediaImages } from './MediaImages';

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
