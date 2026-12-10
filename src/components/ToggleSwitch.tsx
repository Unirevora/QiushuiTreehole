import type { ReactNode } from 'react';

export function ToggleSwitch({
    checked,
    onChange,
    className,
    disabled,
    controls,
    title,
    children,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    className?: string;
    disabled?: boolean;
    controls?: string;
    title?: string;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            role="switch"
            className={className ? `toggle-switch ${className}` : 'toggle-switch'}
            aria-checked={checked}
            aria-controls={controls}
            disabled={disabled}
            title={title}
            onClick={() => onChange(!checked)}
        >
            <span className="toggle-switch-track" aria-hidden="true" />
            {children}
        </button>
    );
}
