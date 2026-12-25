// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { reportContent } from '../../api';
import { ReportDialog } from './ReportDialog';

vi.mock('../../api', () => ({
    fetchReportReasons: async () => [{ id: 1, contents: '其他' }],
    reportContent: vi.fn(),
}));

it('shows the target number and a custom reason selector without submitting on dismissal', async () => {
    const { container } = render(
        <ReportDialog target={{ pid: 39403877 }} onClose={vi.fn()} onReported={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: /举报.*39403877/ }).querySelector('strong')).toBeTruthy();
    expect(container.querySelector('select')).toBeNull();
    expect(screen.queryByRole('button', { name: /切换偏好/ })).toBeNull();
    const submit = screen.getByRole('button', { name: '提交举报' });
    expect(submit.hasAttribute('disabled')).toBe(true);
    fireEvent.click(await screen.findByRole('button', { name: '举报理由，请选择' }));
    fireEvent.click(screen.getByRole('option', { name: '其他' }));
    expect(submit.hasAttribute('disabled')).toBe(false);
    fireEvent.click(screen.getByRole('dialog'));
    expect(reportContent).not.toHaveBeenCalled();
});
