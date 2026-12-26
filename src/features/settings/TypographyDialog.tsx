import { useState } from 'react';
import {
    defaultTypography,
    readingSize,
    readingFonts,
    lineSpacing,
    letterSpacing,
    type Typography,
} from '../../lib/typography';
import { PreferenceSlider } from './PreferenceSlider';
import { PreferencePreview } from './PreferencePreview';
import { PreferenceChoices } from './PreferenceChoices';
import { SettingsDialog } from './SettingsDialog';

const fonts = Object.entries(readingFonts) as [Typography['font'], string][];

export function TypographyDialog({
    typography,
    onPreview,
    onSave,
    onClose,
}: {
    typography: Typography;
    onPreview: (typography: Typography) => void;
    onSave: (typography: Typography) => void;
    onClose: () => void;
}) {
    const [initial] = useState(typography);
    const dirty = (Object.keys(initial) as (keyof Typography)[]).some(
        (key) => initial[key] !== typography[key],
    );
    const update = (change: Partial<Typography>) => onPreview({ ...typography, ...change });
    return (
        <SettingsDialog
            title="阅读排版"
            titleId="typography-title"
            closeLabel="关闭阅读排版"
            onClose={onClose}
            saveActions={{
                dirty,
                onReset: () => onPreview(defaultTypography),
                onSave: () => onSave(typography),
            }}
        >
            <div className="preference-stack reading-settings">
                <PreferencePreview variant="reading" />
                <PreferenceChoices
                    label="正文字体"
                    value={typography.font}
                    options={fonts}
                    onChange={(font) => update({ font })}
                />
                <PreferenceChoices
                    label="正文字重"
                    value={typography.weight}
                    options={[
                        ['regular', '常规'],
                        ['medium', '中等'],
                        ['semibold', '半粗'],
                    ]}
                    onChange={(weight) => update({ weight })}
                />
                <fieldset className="preference-fieldset reading-sliders">
                    <legend>字号与间距</legend>
                    <PreferenceSlider
                        label="正文字号"
                        min={readingSize.min}
                        max={readingSize.max}
                        defaultValue={readingSize.default}
                        value={typography.size}
                        unit=" px"
                        onChange={(size) => update({ size })}
                    />
                    <PreferenceSlider
                        label="行距"
                        min={lineSpacing.min}
                        max={lineSpacing.max}
                        step={lineSpacing.step}
                        defaultValue={lineSpacing.default}
                        value={typography.lineHeight}
                        unit=" 倍"
                        onChange={(lineHeight) => update({ lineHeight })}
                    />
                    <PreferenceSlider
                        label="字距"
                        min={letterSpacing.min}
                        max={letterSpacing.max}
                        step={letterSpacing.step}
                        defaultValue={letterSpacing.default}
                        value={typography.tracking}
                        unit=" em"
                        onChange={(tracking) => update({ tracking })}
                    />
                    <p className="preference-help">点击数值可直接输入，双击滑杆恢复该项默认值。</p>
                </fieldset>
                <PreferenceChoices
                    label="信息流宽度"
                    value={typography.width}
                    options={[
                        ['compact', '紧凑'],
                        ['standard', '标准'],
                        ['wide', '宽阔'],
                    ]}
                    onChange={(width) => update({ width })}
                />
            </div>
        </SettingsDialog>
    );
}
