import { WarningRegular } from '@mingcute/react/core-regular';
import { useEffect, useState } from 'react';
import { AUTH_EXPIRED_EVENT, redirectToTreeholeLogin } from '../api';
import { Notice } from '../components/Notice';
import { ICON_SIZE } from '../components/iconSizes';

/** Stays visible until dismissed, so an expired session always has a way back to login. */
export function AuthExpiredPrompt() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const show = () => setVisible(true);
        window.addEventListener(AUTH_EXPIRED_EVENT, show);
        return () => window.removeEventListener(AUTH_EXPIRED_EVENT, show);
    }, []);

    useEffect(() => {
        if (!visible) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setVisible(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [visible]);

    if (!visible) return null;

    return (
        <Notice
            tone="warning"
            role="alert"
            icon={<WarningRegular size={ICON_SIZE.chrome} />}
            title="登录状态已失效"
            actions={
                <>
                    <button type="button" className="secondary-button" onClick={() => setVisible(false)}>
                        稍后
                    </button>
                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => redirectToTreeholeLogin()}
                    >
                        重新登录
                    </button>
                </>
            }
        >
            重新登录后可以继续浏览和发布树洞。
        </Notice>
    );
}
