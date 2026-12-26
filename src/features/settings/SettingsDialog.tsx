import { type ReactNode, type RefObject, useContext, useLayoutEffect, useRef, useState } from 'react';
import { ICON_SIZE } from '../../components/iconSizes';
import { prefersReducedMotion, sheetTiming } from '../../lib/motion';
import { DropdownSelect } from '../../components/DropdownSelect';
import { PreferenceNavigation, preferencePages, type PreferencePage } from './preferencePages';
import { WindowCloseButton } from '../../components/WindowCloseButton';
import { PreferenceSaveActions } from './PreferenceSaveActions';

const destinations = preferencePages.map(({ id, title, icon: Icon }) => ({
    value: id,
    label: title,
    icon: <Icon size={ICON_SIZE.action} />,
}));

type PreferenceAction = () => void | Promise<boolean | void>;
type SaveActions = {
    onSave: PreferenceAction;
    onReset?: PreferenceAction;
    busy?: boolean;
    disabled?: boolean;
    dirty?: boolean;
    requireExplicitSave?: boolean;
    failureMessage?: string;
};

export function SettingsDialog({
    title,
    titleId,
    closeLabel,
    onClose,
    dialogRef,
    saveActions,
    dismissible = !saveActions?.busy,
    role,
    descriptionId,
    className,
    headerAction,
    children,
    footer,
}: {
    title: ReactNode;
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
    saveActions?: SaveActions;
}) {
    const localRef = useRef<HTMLDialogElement>(null);
    const ref = dialogRef ?? localRef;
    const startedInside = useRef(false);
    const [failed, setFailed] = useState(false);
    const pending = useRef(false);
    const navigation = useContext(PreferenceNavigation);
    const previousHeight = navigation?.previousHeight;
    const disabled = saveActions?.busy || saveActions?.disabled;

    const finish = (next?: PreferencePage) => {
        if (!ref.current?.isConnected) return;
        if (next && navigation) navigation.previousHeight.current = ref.current.offsetHeight;
        onClose();
        if (next) navigation?.navigate(next);
    };

    // Keep failed drafts in the modal, where a page-level toast is obscured by the backdrop.
    const runAction = async (action?: PreferenceAction, done?: () => void) => {
        if (pending.current) return;
        pending.current = true;
        setFailed(false);
        try {
            const result = action?.();
            if (result && (await result) === false) {
                setFailed(true);
                return;
            }
        } catch {
            setFailed(true);
            return;
        } finally {
            pending.current = false;
        }
        done?.();
    };

    const save = (next?: PreferencePage) => {
        if (disabled || pending.current) return;
        if (saveActions?.dirty === false) return finish(next);
        void runAction(saveActions?.onSave, () => finish(next));
    };

    useLayoutEffect(() => {
        const dialog = ref.current;
        if (!dialog || dialog.open) return;
        const from = previousHeight?.current;
        if (previousHeight) previousHeight.current = undefined;
        if (from) dialog.dataset.switching = '';
        dialog.showModal();
        if (from && !prefersReducedMotion()) {
            const height = dialog.offsetHeight;
            if (height !== from)
                dialog.animate(
                    [{ height: `${from}px` }, { height: `${height}px` }],
                    sheetTiming(dialog, 'resize'),
                );
        }
        if (from)
            dialog
                .querySelector<HTMLButtonElement>('.dropdown-select-trigger')
                ?.focus({ preventScroll: true });
        dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus({ preventScroll: true });
    }, [ref, previousHeight]);

    return (
        <dialog
            ref={ref}
            className={className ? `preferences-dialog ${className}` : 'preferences-dialog'}
            role={role}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            data-editable={saveActions ? '' : undefined}
            data-dirty={saveActions?.dirty || undefined}
            onClose={onClose}
            onCancel={(event) => {
                if (!dismissible) event.preventDefault();
            }}
            onPointerDownCapture={(event) => {
                startedInside.current = event.target !== event.currentTarget;
            }}
            onClick={(event) => {
                if (!dismissible || event.target !== event.currentTarget || startedInside.current) return;
                if (!saveActions) event.currentTarget.close();
                else if (!saveActions.requireExplicitSave) save();
            }}
        >
            <header>
                {navigation ? (
                    <DropdownSelect
                        headingId={titleId}
                        label="切换偏好"
                        value={navigation.page}
                        options={destinations}
                        onChange={save}
                        disabled={disabled || saveActions?.requireExplicitSave}
                    />
                ) : (
                    <h2 id={titleId}>{title}</h2>
                )}
                {headerAction}
                <WindowCloseButton
                    label={closeLabel}
                    disabled={!dismissible}
                    onClick={() => ref.current?.close()}
                />
            </header>
            <div className="settings-content">{children}</div>
            {failed && (
                <p className="preference-save-error preference-help preference-error" role="alert">
                    {saveActions?.failureMessage ?? '未能保存偏好，请检查浏览器存储空间后重试。'}
                </p>
            )}
            {saveActions ? (
                <footer>
                    <PreferenceSaveActions
                        busy={saveActions.busy}
                        disabled={saveActions.disabled}
                        onReset={saveActions.onReset ? () => void runAction(saveActions.onReset) : undefined}
                        onSave={() => save()}
                        onClose={onClose}
                    />
                </footer>
            ) : (
                footer && <footer>{footer}</footer>
            )}
        </dialog>
    );
}
