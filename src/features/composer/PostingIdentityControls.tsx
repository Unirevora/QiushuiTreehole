import { useId, useState } from 'react';
import { User4Regular } from '../../components/icons';
import { authorizeIdentityLabels } from '../../api';
import { DropdownSelect } from '../../components/DropdownSelect';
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
    const [authorizing, setAuthorizing] = useState(false);
    const identityTypesId = useId();
    const showIdentityTypes = !exclusiveId && identityTypes.length > 0;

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
    };

    return (
        <>
            <DropdownSelect
                label="发布身份"
                icon={<User4Regular size={ICON_SIZE.action} />}
                disabled={authorizing}
                value={exclusiveId ?? 0}
                placeholder="匿名发布"
                options={[
                    { value: 0, label: '匿名发布' },
                    ...identities.map((item) => ({ value: item.id, label: item.exclusive_id })),
                ]}
                onChange={choose}
            />{' '}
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
