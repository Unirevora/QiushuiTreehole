import { useState } from 'react';
import { CheckRegular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { readPreference } from '../../lib/preferences';
import {
    recentThemeColors,
    serializeThemeColors,
    sharedThemeColor,
    themeColorPalette,
    themeColorPresets,
    type ThemeColors,
} from '../../lib/themeColor';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import type { ThemePicker } from '../../app/useTheme';
import { PreferenceChoices } from './PreferenceChoices';
import { PreferencePreview } from './PreferencePreview';
import { SettingsDialog } from './SettingsDialog';
import { ThemeColorPicker } from './ThemeColorPicker';

const defaultColor = themeColorPresets[0].color;

export function ThemeColorDialog({
    themePicker,
    color,
    onChange,
    onPreview,
    onClose,
}: {
    themePicker: ThemePicker;
    color: ThemeColors;
    onChange: (color: ThemeColors) => void;
    onPreview: (color: ThemeColors) => void;
    onClose: () => void;
}) {
    const [initial] = useState(color);
    const [history] = useState(() => recentThemeColors(readPreference('recent-theme-colors')));
    const [editing, setEditing] = useState(themePicker.effective);
    const [pickerRevision, setPickerRevision] = useState(0);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [invalid, setInvalid] = useState(false);
    const current = color[editing] ?? defaultColor;
    const palette = themeColorPalette(current);
    const dirty =
        invalid || themePicker.changed || serializeThemeColors(initial) !== serializeThemeColors(color);
    const adjusted =
        !themeColorPresets.some((item) => item.color === current) &&
        (color.separate
            ? palette[editing] !== current
            : palette.light !== current || palette.dark !== current);
    const close = () => {
        themePicker.cancel();
        onClose();
    };
    const preview = (value: string) => {
        const seed = value === defaultColor ? null : value;
        onPreview(color.separate ? { ...color, [editing]: seed } : sharedThemeColor(seed));
    };
    const refreshPicker = () => {
        setInvalid(false);
        setPickerRevision((revision) => revision + 1);
    };
    const selectPreset = (value: string) => {
        preview(value);
        refreshPicker();
    };

    return (
        <SettingsDialog
            title="外观与配色"
            titleId="theme-color-title"
            closeLabel="关闭外观与配色"
            onClose={close}
            saveActions={{
                dirty,
                disabled: invalid,
                onReset: () => {
                    onPreview(sharedThemeColor());
                    refreshPicker();
                    themePicker.preview('system');
                },
                onSave: () => themePicker.save(() => onChange(color)),
            }}
        >
            <div className="preference-stack">
                <div className="pinned-preview">
                    <PreferencePreview variant="theme" />
                </div>
                <PreferenceChoices
                    label="外观模式"
                    options={[
                        ['system', '跟随系统'],
                        ['light', '月之亮面'],
                        ['dark', '月之暗面'],
                    ]}
                    value={themePicker.selected}
                    onChange={(mode) => {
                        themePicker.preview(mode);
                        if (mode !== 'system' && !invalid) setEditing(mode);
                    }}
                />
                <div className="preference-switch-list theme-separate">
                    <ToggleSwitch
                        checked={color.separate}
                        disabled={invalid}
                        onChange={(separate) => {
                            if (separate) setEditing(themePicker.effective);
                            onPreview(separate ? { ...color, separate } : sharedThemeColor(color[editing]));
                            refreshPicker();
                        }}
                    >
                        分别设置浅色与深色
                    </ToggleSwitch>
                </div>
                {color.separate && (
                    <PreferenceChoices
                        label="正在编辑"
                        options={[
                            ['light', '浅色配色'],
                            ['dark', '深色配色'],
                        ]}
                        value={editing}
                        disabled={invalid}
                        onChange={setEditing}
                    />
                )}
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
                {history.length > 0 && (
                    <section className="theme-recent" aria-label="最近使用的自定义颜色">
                        <span>最近使用</span>
                        {history.map((seed) => (
                            <button
                                type="button"
                                key={seed}
                                aria-pressed={current === seed}
                                title={seed.toUpperCase()}
                                aria-label={`使用 ${seed.toUpperCase()}`}
                                onClick={() => selectPreset(seed)}
                            >
                                <span style={{ backgroundColor: seed }} />
                            </button>
                        ))}
                    </section>
                )}
                <ThemeColorPicker
                    key={`${editing}-${pickerRevision}`}
                    open={pickerOpen}
                    setOpen={setPickerOpen}
                    color={current}
                    onChange={preview}
                    onInvalidChange={setInvalid}
                />
                {adjusted && !invalid && (
                    <p className="preference-help theme-contrast-note" role="status">
                        已自动调整文字对比度，保留你输入的色值。
                    </p>
                )}
            </div>
        </SettingsDialog>
    );
}
