// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_EXPIRED_EVENT, redirectToTreeholeLogin } from '../api';
import { AuthExpiredPrompt } from './AuthExpiredPrompt';

vi.mock('../api', () => ({
    AUTH_EXPIRED_EVENT: 'qiushui-treehole:auth-expired',
    redirectToTreeholeLogin: vi.fn(() => true),
}));

describe('AuthExpiredPrompt', () => {
    beforeEach(() => vi.mocked(redirectToTreeholeLogin).mockClear());

    it('stays hidden until a request reports an expired session', () => {
        render(<AuthExpiredPrompt />);
        expect(screen.queryByRole('alert')).toBeNull();

        fireEvent(window, new CustomEvent(AUTH_EXPIRED_EVENT));
        expect(screen.getByRole('alert').textContent).toContain('登录状态已失效');
    });

    it('dismisses without leaving the page', () => {
        render(<AuthExpiredPrompt />);
        fireEvent(window, new CustomEvent(AUTH_EXPIRED_EVENT));
        fireEvent.click(screen.getByRole('button', { name: '稍后' }));

        expect(screen.queryByRole('alert')).toBeNull();
        expect(redirectToTreeholeLogin).not.toHaveBeenCalled();
    });

    it('offers a way back to login', () => {
        render(<AuthExpiredPrompt />);
        fireEvent(window, new CustomEvent(AUTH_EXPIRED_EVENT));
        fireEvent.click(screen.getByRole('button', { name: '重新登录' }));

        expect(redirectToTreeholeLogin).toHaveBeenCalledTimes(1);
    });
});
