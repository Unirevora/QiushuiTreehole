import { useState } from 'react';
import { normalizeThemeColor, themeColorChannels, themeColorHex } from '../../lib/themeColor';
import { PreferenceSlider } from './PreferenceSlider';

const channels = ['红', '绿', '蓝'] as const;

export function ThemeColorPicker({
    color,
    onChange,
    onValidityChange,
}: {
    color: string;
    onChange: (color: string) => void;
    onValidityChange: (valid: boolean) => void;
}) {
    const [entry, setEntry] = useState<string>();
    const rgb = themeColorChannels(color);
    const valid = entry === undefined || normalizeThemeColor(entry) !== null;

    return (
        <fieldset className="preference-fieldset">
            <legend>自定义颜色</legend>
            <div className="theme-color-field">
                <span className="theme-color-current" style={{ backgroundColor: color }} aria-hidden="true" />
                <label htmlFor="theme-color-hex">色值</label>
                <input
                    id="theme-color-hex"
                    className="preference-input"
                    value={entry ?? color.toUpperCase()}
                    maxLength={7}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={!valid}
                    aria-describedby="theme-color-hint"
                    onBlur={() => {
                        if (valid) setEntry(undefined);
                    }}
                    onChange={(event) => {
                        const value = event.currentTarget.value.trim();
                        const normalized = normalizeThemeColor(value);
                        setEntry(value);
                        onValidityChange(normalized !== null);
                        if (normalized) onChange(normalized);
                    }}
                />
            </div>
            <p
                className={valid ? 'preference-help' : 'preference-help preference-error'}
                id="theme-color-hint"
            >
                {valid ? '拖动滑杆，或输入十六进制色值。' : '请输入完整的色值，例如 #A43125。'}
            </p>
            {channels.map((label, index) => {
                const colorAt = (value: number) =>
                    themeColorHex(rgb.map((channel, i) => (i === index ? value : channel)));
                return (
                    <PreferenceSlider
                        key={label}
                        label={label}
                        value={rgb[index]}
                        max={255}
                        track={`linear-gradient(to right, ${colorAt(0)}, ${colorAt(255)})`}
                        onChange={(value) => {
                            setEntry(undefined);
                            onValidityChange(true);
                            onChange(colorAt(value));
                        }}
                    />
                );
            })}
        </fieldset>
    );
}
