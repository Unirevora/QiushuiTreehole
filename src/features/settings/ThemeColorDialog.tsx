import { useState } from 'react';
import { themeColorPalette, themeColorPresets } from '../../lib/themeColor';
import { PreferenceSaveActions } from './PreferenceSaveActions';
import { SettingsDialog } from './SettingsDialog';
import { ThemeColorPicker } from './ThemeColorPicker';

const defaultColor = themeColorPresets[0].color;

export function ThemeColorDialog({
    color,
    onChange,
    onClose,
}: {
    color: string | null;
    onChange: (color: string | null) => void;
    onClose: () => void;
}) {
    const current = color ?? defaultColor;
    const [pickerRevision, setPickerRevision] = useState(0);
    const palette = themeColorPalette(current);
    const useDefault = current === defaultColor;
    const applyColor = (value: string) => onChange(value === defaultColor ? null : value);
    const selectPreset = (value: string) => {
        applyColor(value);
        setPickerRevision((revision) => revision + 1);
    };
    return (
        <SettingsDialog
            title="主题色"
            titleId="theme-color-title"
            closeLabel="关闭主题色"
            onClose={onClose}
            footer={
                <PreferenceSaveActions onClose={onClose} onReset={() => onChange(null)} onSave={onClose} />
            }
        >
            <div className="preference-stack">
                <section className="preference-section" aria-labelledby="theme-preview-title">
                    <h3 className="preference-label" id="theme-preview-title">
                        主题预览
                    </h3>
                    <div className="theme-color-preview">
                        <div className="theme-preview-light">
                            <strong
                                style={{ color: useDefault ? 'var(--default-light-accent)' : palette.light }}
                            >
                                浅色外观
                            </strong>
                            <span
                                style={{
                                    backgroundColor: useDefault
                                        ? 'var(--default-light-action)'
                                        : palette.action,
                                }}
                            >
                                主按钮
                            </span>
                        </div>
                        <div className="theme-preview-dark">
                            <strong
                                style={{ color: useDefault ? 'var(--default-dark-accent)' : palette.dark }}
                            >
                                深色外观
                            </strong>
                            <span
                                style={{
                                    backgroundColor: useDefault
                                        ? 'var(--default-dark-action)'
                                        : palette.darkAction,
                                }}
                            >
                                主按钮
                            </span>
                        </div>
                    </div>
                </section>
                <fieldset className="preference-fieldset">
                    <legend>内置主题色</legend>
                    <div className="theme-color-presets">
                        {themeColorPresets.map((preset) => (
                            <label className="preference-choice" key={preset.color}>
                                <input
                                    className="visually-hidden"
                                    type="radio"
                                    name="theme-color-preset"
                                    checked={current === preset.color}
                                    onChange={() => selectPreset(preset.color)}
                                />
                                <span
                                    className="theme-color-swatch"
                                    style={{ backgroundColor: preset.color }}
                                />
                                {preset.name}
                            </label>
                        ))}
                    </div>
                </fieldset>
                <ThemeColorPicker
                    key={pickerRevision}
                    color={current}
                    selected={!themeColorPresets.some((preset) => preset.color === current)}
                    onChange={applyColor}
                />
            </div>
        </SettingsDialog>
    );
}
