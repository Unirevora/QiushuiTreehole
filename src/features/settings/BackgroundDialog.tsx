import { useLayoutEffect, useRef, useState } from 'react';
import { Snowfall } from '../../components/Snowfall';
import { SegmentedControl } from '../../components/SegmentedControl';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import {
    backgroundEffectLimits,
    backgroundStyle,
    defaultBackgroundEffects,
    effectsChanged,
    glassPresets,
    type BackgroundEffects,
} from '../../lib/backgroundEffects';
import { saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { useMotionSettings } from '../../lib/motion';
import { stagePreference } from '../../lib/preferences';
import { useSheetHeight } from '../../lib/useSheetHeight';
import { PreferencePreview } from './PreferencePreview';
import { PreferenceSlider } from './PreferenceSlider';
import { SettingsDialog } from './SettingsDialog';
import { useBackgroundImageDraft } from './useBackgroundImageDraft';

export function BackgroundDialog({
    background,
    effects,
    onChange,
    onEffectsChange,
    onClose,
}: {
    background: string | null;
    effects: BackgroundEffects;
    onChange: (value: string | null) => void;
    onEffectsChange: (effects: BackgroundEffects) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [draftEffects, setDraftEffects] = useState(effects);
    const [saving, setSaving] = useState(false);
    const { draftImage, preview, removing, accept, processing, error, selectImage, removeImage } =
        useBackgroundImageDraft(background);
    const changed = effectsChanged(effects, draftEffects);
    const { systemReducedMotion, reducedMotion, snowing } = useMotionSettings(draftEffects);
    useSheetHeight(dialog, true, `${Boolean(preview)}-${removing}-${draftEffects.snowfall}`);

    const removalNote = useRef<HTMLParagraphElement>(null);
    useLayoutEffect(() => {
        if (removing) removalNote.current?.scrollIntoView({ block: 'nearest' });
    }, [removing]);

    const saveBackground = async () => {
        const undoEffects = changed
            ? stagePreference('background-effects', JSON.stringify(draftEffects))
            : undefined;
        setSaving(true);
        try {
            if (draftImage !== undefined) onChange(await saveCustomBackgroundBlob(draftImage));
            if (changed) onEffectsChange(draftEffects);
        } catch (error) {
            undoEffects?.();
            throw error;
        } finally {
            setSaving(false);
        }
    };

    const updateEffect = <K extends keyof BackgroundEffects>(name: K, value: BackgroundEffects[K]) => {
        setDraftEffects((current) => ({ ...current, [name]: value }));
    };

    const slider = (
        key: keyof typeof backgroundEffectLimits,
        label: string,
        unit = '%',
        disabled = false,
    ) => (
        <PreferenceSlider
            label={label}
            value={draftEffects[key]}
            defaultValue={defaultBackgroundEffects[key]}
            max={backgroundEffectLimits[key]}
            unit={unit}
            disabled={saving || disabled}
            onChange={(value) => updateEffect(key, value)}
        />
    );

    return (
        <SettingsDialog
            title="背景与动效"
            titleId="background-title"
            closeLabel="关闭背景与动效"
            dialogRef={dialog}
            onClose={onClose}
            saveActions={{
                onReset: () => {
                    removeImage();
                    setDraftEffects(defaultBackgroundEffects);
                },
                failureMessage: '保存失败，请检查浏览器存储空间或选择较小的图片。',
                onSave: saveBackground,
                dirty: changed || draftImage !== undefined,
                requireExplicitSave: removing,
                busy: saving,
                disabled: processing,
            }}
        >
            <div className="preference-stack background-adjustments">
                <div className="pinned-preview">
                    <div
                        className={
                            preview ? 'background-preview has-custom-background' : 'background-preview'
                        }
                        role="img"
                        aria-label="背景与动效实时预览"
                        data-snow={snowing || undefined}
                        style={backgroundStyle(draftEffects)}
                    >
                        {preview && <img className="background-preview-image" src={preview} alt="" />}
                        {snowing && <Snowfall density={draftEffects.snowDensity} />}
                        <PreferencePreview variant="background" />
                    </div>
                </div>
                <section aria-labelledby="wallpaper-heading">
                    <div className="background-image-actions">
                        <h3 className="preference-label" id="wallpaper-heading">
                            自定义背景
                        </h3>
                        <label className="background-file secondary-button">
                            <span>{preview ? '更换图片' : '选择图片'}</span>
                            <input
                                type="file"
                                accept={accept}
                                disabled={processing || saving}
                                onChange={(event) => {
                                    const file = event.currentTarget.files?.[0];
                                    event.currentTarget.value = '';
                                    if (file) void selectImage(file);
                                }}
                            />
                        </label>
                        {preview && (
                            <button
                                className="secondary-button"
                                type="button"
                                disabled={processing || saving}
                                onClick={removeImage}
                            >
                                移除背景
                            </button>
                        )}
                    </div>
                    {processing && (
                        <p className="preference-help" role="status">
                            正在处理图片…
                        </p>
                    )}
                    {error && (
                        <p className="preference-help preference-error" role="alert">
                            {error}
                        </p>
                    )}
                    {removing && (
                        <p ref={removalNote} className="preference-help" role="status">
                            点击「保存」才会移除原背景。选择「取消」可保留原图。
                        </p>
                    )}
                    {preview && (
                        <>
                            {slider('backgroundBlur', '背景模糊', ' px')}
                            {slider('transparency', '背景淡化')}
                            {slider('positionX', '水平位置')}
                            {slider('positionY', '垂直位置')}
                            <p className="preference-help">图片铺满屏幕后，位置仅影响超出画面的部分。</p>
                        </>
                    )}
                </section>
                <fieldset className="preference-fieldset" disabled={saving}>
                    <legend>玻璃材质</legend>
                    <SegmentedControl
                        className="segmented-equal glass-presets"
                        role="radiogroup"
                        aria-label="玻璃材质预设"
                    >
                        {glassPresets.map(({ name, controlBlur, controlFade }) => (
                            <label key={name}>
                                <input
                                    type="radio"
                                    name="glass-preset"
                                    value={name}
                                    className="visually-hidden"
                                    checked={
                                        draftEffects.controlBlur === controlBlur &&
                                        draftEffects.controlFade === controlFade
                                    }
                                    onChange={() =>
                                        setDraftEffects((current) => ({
                                            ...current,
                                            controlBlur,
                                            controlFade,
                                        }))
                                    }
                                />
                                <span className="segmented-option">{name}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                    {slider('controlBlur', '控件模糊', ' px')}
                    {slider('controlFade', '控件不透明度')}
                </fieldset>
                <fieldset className="preference-fieldset" disabled={saving}>
                    <legend>动画效果</legend>
                    <div className="preference-switch-list">
                        <ToggleSwitch
                            checked={draftEffects.animations}
                            onChange={(value) => updateEffect('animations', value)}
                        >
                            全局动画
                        </ToggleSwitch>
                        <ToggleSwitch
                            checked={draftEffects.snowfall}
                            disabled={reducedMotion}
                            onChange={(value) => updateEffect('snowfall', value)}
                        >
                            <span>
                                下雪效果<small aria-hidden="true">雪！真实的魔法！</small>
                            </span>
                        </ToggleSwitch>
                        {draftEffects.snowfall && slider('snowDensity', '飘雪密度', '%', reducedMotion)}
                    </div>
                    {systemReducedMotion && (
                        <p className="preference-help" role="status">
                            系统已开启「减少动态效果」，动画和飘雪已暂停。
                        </p>
                    )}
                </fieldset>
            </div>
        </SettingsDialog>
    );
}
