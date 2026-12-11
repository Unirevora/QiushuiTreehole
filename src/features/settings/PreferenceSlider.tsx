import { useId } from 'react';

export function PreferenceSlider({
    label,
    value,
    min = 0,
    max,
    unit = '',
    className,
    onChange,
}: {
    label: string;
    value: number;
    min?: number;
    max: number;
    unit?: string;
    className?: string;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className={className ? `preference-slider ${className}` : 'preference-slider'}>
            <label htmlFor={id}>{label}</label>
            <output htmlFor={id}>
                {value}
                {unit}
            </output>
            <input
                id={id}
                type="range"
                min={min}
                max={max}
                value={value}
                aria-valuetext={unit ? `${value}${unit}` : undefined}
                onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
            />
        </div>
    );
}
