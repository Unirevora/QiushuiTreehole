import type { ReactNode } from 'react';

/** One floating notice style for transient messages and for prompts that need an action. */
export function Notice({
    tone = 'info',
    role = 'status',
    icon,
    title,
    children,
    actions,
}: {
    tone?: 'info' | 'warning';
    role?: 'status' | 'alert';
    icon?: ReactNode;
    title?: string;
    children?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div className={`notice notice-${tone} glass-surface`} role={role}>
            {icon && (
                <span className="notice-icon" aria-hidden="true">
                    {icon}
                </span>
            )}
            <div className="notice-text">
                {title && <strong>{title}</strong>}
                {children && <span>{children}</span>}
            </div>
            {actions && <div className="notice-actions">{actions}</div>}
        </div>
    );
}
