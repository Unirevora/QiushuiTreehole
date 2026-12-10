import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
    failed: boolean;
}

/** Keeps a render failure inside the interface instead of leaving the page blank. */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
    state: ErrorBoundaryState = { failed: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        console.error('[秋水] 界面渲染失败', error);
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div className="app-error-boundary" role="alert">
                <strong>界面出了点问题</strong>
                <span>刷新页面即可恢复，已保存的草稿和偏好不会丢失。</span>
                <button type="button" className="primary-button" onClick={() => window.location.reload()}>
                    刷新页面
                </button>
            </div>
        );
    }
}
