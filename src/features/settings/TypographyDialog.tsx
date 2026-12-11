import { useId, type CSSProperties } from 'react';
import { SegmentedControl } from '../../components/SegmentedControl';
import { defaultTypography, readingSize, type Typography } from '../../lib/typography';
import { PreferenceSaveActions } from './PreferenceSaveActions';
import { PreferenceSlider } from './PreferenceSlider';
import { SettingsDialog } from './SettingsDialog';

const fonts = [
    { value: 'source-han', label: '思源黑体' },
    { value: 'browser', label: '浏览器默认' },
] as const;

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
    const fontGroup = useId();
    return (
        <SettingsDialog
            title="字体与字号"
            titleId="typography-title"
            closeLabel="关闭字体与字号"
            onClose={onClose}
            footer={
                <>
                    <button
                        className="secondary-button preference-reset"
                        type="button"
                        onClick={() => onPreview(defaultTypography)}
                    >
                        恢复默认
                    </button>
                    <PreferenceSaveActions
                        onClose={onClose}
                        onSave={() => {
                            onSave(typography);
                            onClose();
                        }}
                    />
                </>
            }
        >
            <div className="preference-stack">
                <section className="preference-section" aria-labelledby="typography-preview-title">
                    <h3 className="preference-label" id="typography-preview-title">
                        正文预览
                    </h3>
                    <div
                        className="typography-preview"
                        data-body-font={typography.font}
                        style={{ '--reading-size': `${typography.size}px` } as CSSProperties}
                    >
                        晚风穿过未名湖畔，湖面上的灯影慢慢散开。
                        <br />
                        Take the long way home.
                    </div>
                </section>
                <fieldset className="preference-fieldset">
                    <legend>正文字体</legend>
                    <SegmentedControl className="segmented-equal">
                        {fonts.map(({ value, label }) => (
                            <label key={value}>
                                <input
                                    className="visually-hidden"
                                    type="radio"
                                    name={fontGroup}
                                    checked={typography.font === value}
                                    onChange={() => onPreview({ ...typography, font: value })}
                                />
                                <span className="segmented-option">{label}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                </fieldset>
                <div className="typography-size">
                    <PreferenceSlider
                        label="正文字号"
                        min={readingSize.min}
                        max={readingSize.max}
                        value={typography.size}
                        unit=" px"
                        onChange={(size) => onPreview({ ...typography, size })}
                    />
                    <button
                        className="secondary-button"
                        type="button"
                        aria-pressed={typography.size === readingSize.default}
                        onClick={() => onPreview({ ...typography, size: readingSize.default })}
                    >
                        默认字号 · {readingSize.default} px
                    </button>
                </div>
            </div>
        </SettingsDialog>
    );
}
