import type { CSSProperties } from 'react';
import { useId } from 'react';

export function PreferenceSlider({
    label,
    value,
    max,
    unit = '',
    track,
    onChange,
}: {
    label: string;
    value: number;
    max: number;
    unit?: string;
    track?: string;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className="preference-slider">
            <label htmlFor={id}>{label}</label>
            <output htmlFor={id}>
                {value}
                {unit}
            </output>
            <input
                id={id}
                type="range"
                min={0}
                max={max}
                value={value}
                aria-valuetext={unit ? `${value}${unit}` : undefined}
                className={track ? 'color-channel' : undefined}
                style={track ? ({ '--channel-track': track } as CSSProperties) : undefined}
                onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
            />
        </div>
    );
}
