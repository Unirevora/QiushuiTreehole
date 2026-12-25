import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { DropdownCaret } from './DropdownCaret';
import { ICON_SIZE } from './iconSizes';
import { CheckRegular } from './icons';
import { observeDropdownPlacement } from './dropdownPlacement';

export function DropdownSelect<T extends string | number>({
    label,
    options,
    value,
    onChange,
    disabled,
    placeholder,
    headingId,
    headingLevel = 'h2',
    triggerText,
    icon,
}: {
    label: string;
    options: readonly { value: T; label: string; icon?: ReactNode }[];
    value: T | '';
    onChange: (value: T) => void;
    disabled?: boolean;
    placeholder?: string;
    headingId?: string;
    headingLevel?: 'h1' | 'h2';
    triggerText?: string;
    icon?: ReactNode;
}) {
    const Heading = headingLevel;
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const selected = options.find((item) => item.value === value);

    useLayoutEffect(() => {
        if (!open) return;
        const panel = menu.current!;
        const anchor = trigger.current!;
        const stopPlacement = observeDropdownPlacement(anchor, panel);
        const active =
            panel.querySelector<HTMLButtonElement>('[aria-selected=true]') ?? panel.querySelector('button');
        active?.focus({ preventScroll: true });
        if (active) panel.scrollTop = Math.max(0, active.offsetTop - panel.clientHeight / 2);
        const outside = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('pointerdown', outside);
        return () => {
            stopPlacement();
            document.removeEventListener('pointerdown', outside);
        };
    }, [open]);

    const close = () => {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
    };
    const keyboard = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            close();
            return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        if (!open) {
            setOpen(true);
            return;
        }
        const buttons = Array.from(menu.current!.querySelectorAll('button'));
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const next = (index + step + buttons.length) % buttons.length;
        if (event.key === 'Home') buttons[0]?.focus();
        else if (event.key === 'End') buttons.at(-1)?.focus();
        else buttons[next]?.focus();
    };

    const button = (
        <button
            ref={trigger}
            type="button"
            className="dropdown-select-trigger"
            aria-label={
                headingId
                    ? `${triggerText ?? selected?.label}，${label}`
                    : `${label}，${selected?.label ?? placeholder}`
            }
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            disabled={disabled}
            onClick={() => setOpen(!open)}
        >
            {icon}
            <span id={headingId}>{triggerText ?? selected?.label ?? placeholder}</span>
            <DropdownCaret />
        </button>
    );
    return (
        <div
            ref={root}
            className={`dropdown-select${headingId ? ' is-heading' : ''}`}
            onKeyDown={keyboard}
            onBlur={(event) => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
        >
            {headingId ? <Heading aria-labelledby={headingId}>{button}</Heading> : button}
            {open && (
                <div
                    ref={menu}
                    id={id}
                    role="listbox"
                    aria-label={label}
                    className="popover dropdown-panel dropdown-options dropdown-select-menu"
                >
                    {options.map((item) => (
                        <button
                            key={item.value}
                            role="option"
                            type="button"
                            tabIndex={-1}
                            aria-selected={item === selected}
                            className={item === selected ? 'active' : undefined}
                            onClick={() => {
                                close();
                                if (item !== selected) onChange(item.value);
                            }}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                            {item === selected && <CheckRegular size={ICON_SIZE.menu} />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
