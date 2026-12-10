// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BackToTop } from './BackToTop';

function setScrollY(value: number) {
    Object.defineProperty(window, 'scrollY', { configurable: true, value });
}

describe('BackToTop', () => {
    beforeEach(() => {
        setScrollY(0);
        vi.mocked(window.scrollTo).mockClear();
    });

    it('stays hidden and unfocusable near the top', () => {
        render(<BackToTop />);
        const button = screen.getByRole('button', { name: '回到顶部' });

        expect(button.hasAttribute('data-visible')).toBe(false);
        expect(button.hasAttribute('inert')).toBe(true);
    });

    it('appears after scrolling and returns to the top', async () => {
        render(<BackToTop />);
        setScrollY(900);
        fireEvent.scroll(window);

        const button = screen.getByRole('button', { name: '回到顶部' });
        await waitFor(() => expect(button.hasAttribute('data-visible')).toBe(true));
        expect(button.hasAttribute('inert')).toBe(false);

        fireEvent.click(button);
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    });
});
