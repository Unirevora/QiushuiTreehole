import type { MouseEventHandler, ReactNode } from 'react';

export function PostBanner({
    className,
    icon,
    children,
    onClick,
}: {
    className: string;
    icon: ReactNode;
    children: ReactNode;
    onClick?: MouseEventHandler<HTMLDivElement>;
}) {
    return (
        <div className={`post-banner ${className}`} onClick={onClick}>
            {icon}
            <span className="post-banner-content">{children}</span>
        </div>
    );
}
