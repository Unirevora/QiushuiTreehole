// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Composer } from './Composer';

it('pairs the bounty field with its deduction note and preserves the amount while toggled off', () => {
    render(<Composer tags={[]} identities={[]} onNotice={vi.fn()} onPublished={vi.fn()} />);
    const toggle = screen.getByRole('button', { name: '悬赏' });
    fireEvent.click(toggle);
    const amount = screen.getByRole('spinbutton', { name: '悬赏树叶数' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(document.getElementById(amount.getAttribute('aria-describedby')!)?.textContent).toContain(
        '不返还',
    );
    fireEvent.change(amount, { target: { value: '28' } });
    fireEvent.click(toggle);
    expect(screen.queryByRole('spinbutton')).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByDisplayValue('28')).toBeTruthy();
});
