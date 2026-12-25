import { useState } from 'react';
import { CheckRegular, HeartFilled, MoonRegular, SunRegular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { PkuEmblem } from '../../components/PkuEmblem';
import { themeColorPresets } from '../../lib/themeColor';
import { PreferenceSaveActions } from './PreferenceSaveActions';
import { SettingsDialog } from './SettingsDialog';
import { ThemeColorPicker } from './ThemeColorPicker';

const defaultColor = themeColorPresets[0].color;

function ThemePreview() {
    return (
        <div className="theme-color-preview">
            {(['light', 'dark'] as const).map((mode) => {
                const Icon = mode === 'light' ? SunRegular : MoonRegular;
                return (
                    <div className={`theme-preview-${mode}`} key={mode}>
                        <PkuEmblem className="theme-preview-emblem" />
                        <strong>
                            <Icon size={ICON_SIZE.action} />
                            {mode === 'light' ? '浅色' : '深色'}
                        </strong>
                        <div className="theme-preview-actions" aria-hidden="true">
                            <span>发布</span>
                            <HeartFilled size={ICON_SIZE.action} />
                            24
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export function ThemeColorDialog({
    color,
    onChange,
    onPreview,
    onClose,
}: {
    color: string | null;
    onChange: (color: string | null) => void;
    onPreview: (color: string | null) => void;
    onClose: () => void;
}) {
    const current = color ?? defaultColor;
    const [pickerRevision, setPickerRevision] = useState(0);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [invalid, setInvalid] = useState(false);
    const preview = (value: string) => onPreview(value === defaultColor ? null : value);
    const selectPreset = (value: string) => {
        preview(value);
        setInvalid(false);
        setPickerRevision((revision) => revision + 1);
    };
    return (
        <SettingsDialog
            title="主题色"
            titleId="theme-color-title"
            closeLabel="关闭主题色"
            onClose={onClose}
            footer={
                <PreferenceSaveActions
                    onClose={onClose}
                    disabled={invalid}
                    onReset={() => selectPreset(defaultColor)}
                    onSave={() => {
                        onChange(color);
                        onClose();
                    }}
                />
            }
        >
            <div className="preference-stack">
                <section className="preference-section" aria-labelledby="theme-preview-title">
                    <h3 className="preference-label" id="theme-preview-title">
                        外观预览
                    </h3>
                    <ThemePreview />
                </section>
                <fieldset className="preference-fieldset">
                    <legend>内置主题色</legend>
                    <div className="theme-color-presets">
                        {themeColorPresets.map(({ color: seed, name }) => (
                            <label key={seed}>
                                <input
                                    className="visually-hidden"
                                    type="radio"
                                    name="theme-color-preset"
                                    checked={current === seed}
                                    onChange={() => selectPreset(seed)}
                                />
                                <span className="theme-color-swatch" style={{ backgroundColor: seed }}>
                                    <CheckRegular size={ICON_SIZE.heading} aria-hidden="true" />
                                </span>
                                {name}
                            </label>
                        ))}
                    </div>
                </fieldset>
                <ThemeColorPicker
                    key={pickerRevision}
                    open={pickerOpen}
                    setOpen={setPickerOpen}
                    color={current}
                    onChange={preview}
                    onInvalidChange={setInvalid}
                />
            </div>
        </SettingsDialog>
    );
}
