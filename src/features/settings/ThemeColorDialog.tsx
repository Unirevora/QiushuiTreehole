import { useState } from 'react';
import { CheckRegular, HeartFilled, MoonRegular, SunRegular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { PkuEmblem } from '../../components/PkuEmblem';
import { themeColorPresets } from '../../lib/themeColor';
import { SegmentedControl } from '../../components/SegmentedControl';
import type { ThemePicker } from '../../app/useTheme';
import { SettingsDialog } from './SettingsDialog';
import { ThemeColorPicker } from './ThemeColorPicker';

const defaultColor = themeColorPresets[0].color;
const modes = [
    { value: 'light', label: '月之亮面' },
    { value: 'dark', label: '月之暗面' },
] as const;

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
    themePicker,
    color,
    onChange,
    onPreview,
    onClose,
}: {
    themePicker: ThemePicker;
    color: string | null;
    onChange: (color: string | null) => void;
    onPreview: (color: string | null) => void;
    onClose: () => void;
}) {
    const current = color ?? defaultColor;
    const close = () => {
        themePicker.cancel();
        onClose();
    };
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
            onClose={close}
            saveActions={{
                disabled: invalid,
                onReset: () => {
                    selectPreset(defaultColor);
                    themePicker.preview('system');
                },
                onSave: () => {
                    themePicker.save();
                    onChange(color);
                },
            }}
        >
            <div className="preference-stack">
                <ThemePreview />
                <fieldset className="preference-fieldset">
                    <legend>外观模式</legend>
                    <SegmentedControl className="segmented-equal">
                        {modes.map(({ value, label }) => (
                            <label key={value}>
                                <input
                                    type="radio"
                                    name="theme-mode"
                                    className="visually-hidden"
                                    checked={themePicker.selected === value}
                                    onClick={() => {
                                        // A system-matched radio is already checked, so it emits no change.
                                        if (themePicker.selected === value) themePicker.preview(value);
                                    }}
                                    onChange={() => themePicker.preview(value)}
                                />
                                <span className="segmented-option">{label}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                </fieldset>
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
