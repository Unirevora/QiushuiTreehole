import { type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react';
import { WindowCloseButton } from '../../components/WindowCloseButton';

export function SettingsDialog({
    title,
    titleId,
    closeLabel,
    onClose,
    dialogRef,
    dismissible = true,
    role,
    descriptionId,
    className,
    headerAction,
    children,
    footer,
}: {
    title: string;
    titleId: string;
    closeLabel: string;
    onClose: () => void;
    dialogRef?: RefObject<HTMLDialogElement | null>;
    dismissible?: boolean;
    role?: 'alertdialog';
    descriptionId?: string;
    className?: string;
    headerAction?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
}) {
    const localRef = useRef<HTMLDialogElement>(null);
    const ref = dialogRef ?? localRef;

    useLayoutEffect(() => {
        const dialog = ref.current;
        if (!dialog || dialog.open) return;
        dialog.showModal();
        dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus({ preventScroll: true });
    }, [ref]);

    return (
        <dialog
            ref={ref}
            className={className ? `preferences-dialog ${className}` : 'preferences-dialog'}
            role={role}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onClose={onClose}
            onCancel={(event) => {
                if (!dismissible) event.preventDefault();
            }}
            onClick={(event) => {
                if (dismissible && event.target === event.currentTarget) event.currentTarget.close();
            }}
        >
            <header>
                <h2 id={titleId}>{title}</h2>
                {headerAction}
                <WindowCloseButton
                    label={closeLabel}
                    disabled={!dismissible}
                    onClick={() => ref.current?.close()}
                />
            </header>
            <div className="settings-content">{children}</div>
            {footer && <footer>{footer}</footer>}
        </dialog>
    );
}
