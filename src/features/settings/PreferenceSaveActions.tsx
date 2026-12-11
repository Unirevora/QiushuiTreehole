import { Loading3Regular } from '@mingcute/react/core-regular';
import { ICON_SIZE } from '../../components/iconSizes';

export function PreferenceSaveActions({
    onClose,
    onSave,
    busy = false,
    disabled = false,
}: {
    onClose: () => void;
    onSave: () => void;
    busy?: boolean;
    disabled?: boolean;
}) {
    return (
        <>
            <button className="secondary-button" type="button" disabled={busy} onClick={onClose}>
                取消
            </button>
            <button className="primary-button" type="button" disabled={busy || disabled} onClick={onSave}>
                {busy && <Loading3Regular className="spin" size={ICON_SIZE.menu} />}
                {busy ? '保存中…' : '保存'}
            </button>
        </>
    );
}
