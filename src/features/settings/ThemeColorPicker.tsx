import { DownRegular } from '../../components/icons';
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ICON_SIZE } from '../../components/iconSizes';
import {
    normalizeThemeColor,
    themeColorFromHsv,
    themeColorHsv,
    themeColorPresets,
} from '../../lib/themeColor';
import { PreferenceSlider } from './PreferenceSlider';
import { prefersReducedMotion, scrollBehavior } from '../../lib/motion';

const clampChannel = (value: number) => Math.max(0, Math.min(1, value));

export function ThemeColorPicker({
    open,
    setOpen,
    color,
    onChange,
    onInvalidChange,
}: {
    open: boolean;
    setOpen: (open: boolean) => void;
    color: string;
    onChange: (color: string) => void;
    onInvalidChange: (invalid: boolean) => void;
}) {
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const picker = useRef<HTMLElement>(null);
    const [entry, setEntry] = useState<string>();
    const [[hue, saturation, value], setHsv] = useState(() => themeColorHsv(color));
    const valid = entry === undefined || normalizeThemeColor(entry) !== null;

    const revealControls = () =>
        picker.current?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
    useEffect(() => {
        if (open && prefersReducedMotion()) revealControls();
    }, [open]);

    const select = (nextHue: number, nextSaturation: number, nextValue: number) => {
        setHsv([nextHue, nextSaturation, nextValue]);
        setEntry(undefined);
        onInvalidChange(false);
        onChange(themeColorFromHsv(nextHue, nextSaturation, nextValue));
    };

    const selectPoint = (event: PointerEvent<HTMLButtonElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        select(
            hue,
            clampChannel((event.clientX - bounds.left) / bounds.width),
            clampChannel(1 - (event.clientY - bounds.top) / bounds.height),
        );
    };

    return (
        <section
            ref={picker}
            className="theme-picker"
            onKeyDown={(event) => {
                if (!open || event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
                trigger.current?.focus();
            }}
        >
            <div className="theme-picker-header">
                <button
                    type="button"
                    ref={trigger}
                    className="theme-picker-trigger preference-label"
                    aria-expanded={open}
                    aria-controls={id}
                    onClick={() => setOpen(!open)}
                >
                    自定义颜色 <DownRegular size={ICON_SIZE.action} aria-hidden="true" />
                </button>
                <label className="theme-color-field">
                    <span style={{ backgroundColor: color }} aria-hidden="true" />
                    <input
                        aria-label="十六进制色值"
                        value={entry ?? color.toUpperCase()}
                        maxLength={7}
                        spellCheck={false}
                        autoComplete="off"
                        aria-invalid={!valid}
                        aria-describedby={valid ? undefined : `${id}-error`}
                        onChange={(event) => {
                            const next = event.currentTarget.value.trim();
                            const normalized = normalizeThemeColor(next);
                            setEntry(next);
                            onInvalidChange(!normalized);
                            if (normalized) {
                                setHsv(themeColorHsv(normalized));
                                onChange(normalized);
                            }
                        }}
                    />
                </label>
                <output className="visually-hidden" id={`${id}-value`}>
                    {color}
                </output>
            </div>
            {!valid && (
                <p className="preference-help preference-error" id={`${id}-error`}>
                    请输入完整色值，例如 #A43125。
                </p>
            )}
            <div
                id={id}
                className="theme-picker-fold"
                inert={!open}
                aria-hidden={!open}
                onTransitionEnd={(event) => {
                    if (
                        open &&
                        event.target === event.currentTarget &&
                        event.propertyName === 'grid-template-rows'
                    )
                        revealControls();
                }}
            >
                <div className="theme-picker-controls" role="group" aria-label="自定义取色器">
                    <button
                        type="button"
                        className="theme-color-plane"
                        aria-label="饱和度与明度，使用方向键微调"
                        aria-describedby={`${id}-value`}
                        style={
                            {
                                '--picker-hue': themeColorFromHsv(hue, 1, 1),
                                '--picker-x': `${saturation * 100}%`,
                                '--picker-y': `${(1 - value) * 100}%`,
                            } as CSSProperties
                        }
                        onPointerDown={(event) => {
                            if (event.button !== 0) return;
                            event.currentTarget.setPointerCapture(event.pointerId);
                            selectPoint(event);
                        }}
                        onPointerMove={(event) => {
                            if (event.currentTarget.hasPointerCapture(event.pointerId)) selectPoint(event);
                        }}
                        onKeyDown={(event) => {
                            const step = event.shiftKey ? 0.1 : 0.02;
                            const delta = {
                                ArrowLeft: [-step, 0],
                                ArrowRight: [step, 0],
                                ArrowUp: [0, step],
                                ArrowDown: [0, -step],
                            }[event.key];
                            if (!delta) return;
                            event.preventDefault();
                            select(hue, clampChannel(saturation + delta[0]), clampChannel(value + delta[1]));
                        }}
                    >
                        <span aria-hidden="true" />
                    </button>
                    <PreferenceSlider
                        className="theme-picker-hue"
                        label="色相"
                        value={Math.min(359, Math.round(hue))}
                        max={359}
                        defaultValue={Math.round(themeColorHsv(themeColorPresets[0].color)[0])}
                        unit="°"
                        onChange={(nextHue) => select(nextHue, saturation, value)}
                    />
                </div>
            </div>
        </section>
    );
}
