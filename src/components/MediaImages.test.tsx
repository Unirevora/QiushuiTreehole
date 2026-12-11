// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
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
