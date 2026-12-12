import { useState, type CSSProperties } from 'react';
import { themeColorPresets } from '../../lib/themeColor';
import { PreferenceSaveActions } from './PreferenceSaveActions';
import { SettingsDialog } from './SettingsDialog';
import { ThemeColorPicker } from './ThemeColorPicker';

const defaultColor = themeColorPresets[0].color;
// Older preferences can store the default seed explicitly. The dialog has always
// shown the built-in swatches for that seed even if a custom palette is active.
const defaultPreview = {
    '--custom-light-accent': 'var(--default-light-accent)',
    '--custom-primary-action': 'var(--default-light-action)',
    '--custom-dark-accent': 'var(--default-dark-accent)',
    '--custom-dark-action': 'var(--default-dark-action)',
} as CSSProperties;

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
                    <div
                        className="theme-color-preview"
                        style={color === defaultColor ? defaultPreview : undefined}
                    >
                        <div className="theme-preview-light">
                            <strong>浅色外观</strong>
                            <p>晚风穿过未名湖畔。</p>
                            <div className="theme-preview-row">
                                <span className="theme-preview-link">链接</span>
                                <span className="theme-preview-chip">选中</span>
                                <span className="theme-preview-action">主按钮</span>
                            </div>
                        </div>
                        <div className="theme-preview-dark">
                            <strong>深色外观</strong>
                            <p>晚风穿过未名湖畔。</p>
                            <div className="theme-preview-row">
                                <span className="theme-preview-link">链接</span>
                                <span className="theme-preview-chip">选中</span>
                                <span className="theme-preview-action">主按钮</span>
                            </div>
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
