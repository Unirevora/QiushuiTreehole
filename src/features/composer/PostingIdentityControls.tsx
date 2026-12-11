import { useEffect, useId, useRef, useState } from 'react';
import { CheckRegular, User4Regular } from '@mingcute/react/core-regular';
import { authorizeIdentityLabels } from '../../api';
import { DropdownCaret } from '../../components/DropdownCaret';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import type { PostingIdentity } from '../../types';
import { IDENTITY_LABELS } from './identityLabels';
import { ICON_SIZE } from '../../components/iconSizes';

export function PostingIdentityControls({
    identities,
    exclusiveId,
    identityTypes,
    onExclusiveIdChange,
    onIdentityTypesChange,
    onNotice,
}: {
    identities: PostingIdentity[];
    exclusiveId?: number;
    identityTypes: number[];
    onExclusiveIdChange: (id?: number) => void;
    onIdentityTypesChange: (types: number[]) => void;
    onNotice: (message: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [authorizing, setAuthorizing] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const listboxId = useId();
    const identityTypesId = useId();
    const current = identities.find((identity) => identity.id === exclusiveId);
    const showIdentityTypes = !exclusiveId && identityTypes.length > 0;

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (rootRef.current?.contains(event.target as Node)) return;
            setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || !rootRef.current?.contains(document.activeElement)) return;
            event.preventDefault();
            setOpen(false);
            rootRef.current.querySelector('button')?.focus();
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown, true);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown, true);
        };
    }, [open]);

    const toggleIdentityLabels = async (checked: boolean) => {
        if (!checked) {
            onIdentityTypesChange([]);
            return;
        }
        try {
            setAuthorizing(true);
            await authorizeIdentityLabels();
            onIdentityTypesChange([1, 2, 3]);
        } catch (error) {
            onNotice(error instanceof Error ? error.message : '身份标识授权失败');
        } finally {
            setAuthorizing(false);
        }
    };

    const choose = (value: number) => {
        onExclusiveIdChange(value || undefined);
        if (value) onIdentityTypesChange([]);
        setOpen(false);
    };

    return (
        <>
            <div className="identity-select" ref={rootRef}>
                <button
                    type="button"
                    className="identity-select-trigger"
                    aria-label="发布身份"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    disabled={authorizing}
                    onClick={() => setOpen((value) => !value)}
                >
                    <User4Regular size={ICON_SIZE.action} />
                    <span>{current?.exclusive_id ?? '匿名发布'}</span>
                    <DropdownCaret />
                </button>
                {open && (
                    <div
                        className="popover identity-popover"
                        id={listboxId}
                        role="listbox"
                        aria-label="发布身份"
                    >
                        <button
                            type="button"
                            role="option"
                            aria-selected={!exclusiveId}
                            className={!exclusiveId ? 'active' : ''}
                            onClick={() => choose(0)}
                        >
                            <span>匿名发布</span>
                            {!exclusiveId && <CheckRegular size={ICON_SIZE.compact} />}
                        </button>
                        {identities.map((identity) => (
                            <button
                                type="button"
                                role="option"
                                key={identity.id}
                                aria-selected={exclusiveId === identity.id}
                                className={exclusiveId === identity.id ? 'active' : ''}
                                onClick={() => choose(identity.id)}
                            >
                                <span>{identity.exclusive_id}</span>
                                {exclusiveId === identity.id && <CheckRegular size={ICON_SIZE.compact} />}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <ToggleSwitch
                className="identity-toggle"
                checked={showIdentityTypes}
                disabled={Boolean(exclusiveId) || authorizing}
                controls={identityTypesId}
                onChange={(enabled) => void toggleIdentityLabels(enabled)}
                title={exclusiveId ? '使用昵称时不能展示身份标识' : '展示身份标识'}
            >
                身份标识
            </ToggleSwitch>
            <div
                id={identityTypesId}
                className="identity-types"
                role="group"
                aria-label="选择身份标识"
                inert={!showIdentityTypes}
            >
                <div className="identity-type-options">
                    {IDENTITY_LABELS.map((item) => (
                        <label key={item.id}>
                            <input
                                type="checkbox"
                                checked={identityTypes.includes(item.id)}
                                onChange={(event) =>
                                    onIdentityTypesChange(
                                        event.target.checked
                                            ? [...identityTypes, item.id].sort()
                                            : identityTypes.filter((id) => id !== item.id),
                                    )
                                }
                            />
                            <span>{item.label}</span>
                        </label>
                    ))}
                </div>
            </div>
        </>
    );
}
