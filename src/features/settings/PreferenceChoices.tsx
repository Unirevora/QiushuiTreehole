import { useId } from 'react';
import { SegmentedControl } from '../../components/SegmentedControl';

export function PreferenceChoices<T extends string | number | boolean>({
    label,
    options,
    value,
    onChange,
    disabled,
    compact,
}: {
    label: string;
    options: readonly (readonly [T, string])[];
    value: T;
    onChange: (value: T) => void;
    disabled?: boolean;
    compact?: boolean;
}) {
    const group = useId();
    const controls = (
        <SegmentedControl className="segmented-equal" role="radiogroup" aria-labelledby={group}>
            {options.map(([key, text]) => (
                <label key={String(key)}>
                    <input
                        className="visually-hidden"
                        type="radio"
                        name={group}
                        disabled={disabled}
                        checked={key === value}
                        onChange={() => onChange(key)}
                    />
                    <span className="segmented-option">{text}</span>
                </label>
            ))}
        </SegmentedControl>
    );
    if (compact)
        return (
            <div className="preference-choice">
                <span id={group}>{label}</span>
                {controls}
            </div>
        );
    return (
        <fieldset className="preference-fieldset">
            <legend id={group}>{label}</legend>
            {controls}
        </fieldset>
    );
}
