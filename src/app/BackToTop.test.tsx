// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BackToTop } from './BackToTop';

function renderWithViewport() {
    const viewport = Object.assign(document.createElement('div'), { scrollTo: vi.fn() });
    render(<BackToTop scrollRef={{ current: viewport }} />);
    return viewport;
}

describe('BackToTop', () => {
    it('stays hidden and unfocusable near the top', () => {
        renderWithViewport();
        const button = screen.getByRole('button', { name: '回到顶部' });

        expect(button.hasAttribute('data-visible')).toBe(false);
        expect(button.hasAttribute('inert')).toBe(true);
    });

    it('appears after scrolling and returns to the top', async () => {
        const viewport = renderWithViewport();
        viewport.scrollTop = 900;
        fireEvent.scroll(viewport);

        const button = screen.getByRole('button', { name: '回到顶部' });
        await waitFor(() => expect(button.hasAttribute('data-visible')).toBe(true));
        expect(button.hasAttribute('inert')).toBe(false);

        fireEvent.click(button);
        expect(viewport.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    });
});
