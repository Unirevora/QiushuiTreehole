// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { RichText } from './RichText';

it('keeps the longest literal match and locale-equivalent text highlighted', () => {
    const terms = ['燕', ' 燕园 ', '燕园', 'İ'.toLocaleLowerCase()];
    const { container, rerender } = render(<RichText text="燕园燕" highlightTerms={terms} />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['燕园', '燕']);
    rerender(<RichText text="İ" highlightTerms={terms} />);
    expect(container.querySelector('mark')?.textContent).toBe('İ');
});

it('preserves plain text, literal search terms, links and both kinds of hole references', () => {
    const onPid = vi.fn();
    const { container, rerender } = render(<RichText text="燕园随记" />);
    expect(container.childNodes).toHaveLength(1);
    expect(container.firstChild?.nodeType).toBe(Node.TEXT_NODE);

    const text = 'A+B https://example.com/path #12345 98765';
    const terms = ['a+b', '12345'];
    rerender(<RichText text={text} highlightTerms={terms} onPid={onPid} />);
    expect(container.textContent).toBe(text);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['A+B', '12345']);
    expect(screen.getByRole('link').getAttribute('href')).toBe('https://example.com/path');
    fireEvent.click(screen.getByRole('button', { name: '#12345' }));
    fireEvent.click(screen.getByRole('button', { name: '98765' }));
    expect(onPid.mock.calls).toEqual([[12345], [98765]]);

    rerender(<RichText text={text} highlightTerms={terms} />);
    expect(container.textContent).toBe(text);
    expect(container.querySelector('strong')?.textContent).toBe('#12345');
    expect(screen.queryByRole('button')).toBeNull();
});
