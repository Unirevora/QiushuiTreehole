// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { defaultTypography, readTypography } from '../../lib/typography';
import { useAppearancePreferences } from './useAppearancePreferences';
import { TypographyDialog } from './TypographyDialog';

function Preview() {
    const { typography, setTypographyPreview, saveTypography } = useAppearancePreferences();
    return (
        <TypographyDialog
            typography={typography}
            onPreview={setTypographyPreview}
            onSave={saveTypography}
            onClose={() => setTypographyPreview(null)}
        />
    );
}

test('all reading controls preview live and reset stays reversible until saved', async () => {
    const initial = { ...defaultTypography, size: 17 };
    localStorage.setItem('qiushui-treehole-typography', JSON.stringify(initial));
    render(<Preview />);
    await act(async () => {});
    const root = document.documentElement;
    const choose = (name: string) => fireEvent.click(screen.getByText(name));
    choose('恢复默认');
    expect(root.style.getPropertyValue('--reading-size')).toBe('16px');
    expect(readTypography()).toEqual(initial);
    choose('取消');
    expect(root.style.getPropertyValue('--reading-size')).toBe('17px');
    choose('系统宋体');
    choose('半粗');
    choose('宽阔');
    expect(root.dataset.bodyFont).toBe('serif');
    expect(root.dataset.feedWidth).toBe('wide');
    expect(root.style.getPropertyValue('--reading-weight')).toBe('600');
    fireEvent.change(screen.getByLabelText('行距'), { target: { value: '1.86' } });
    expect(root.style.getPropertyValue('--leading-body')).toBe('1.86');
    fireEvent.change(screen.getByLabelText('字距'), { target: { value: '0.07' } });
    expect(root.style.getPropertyValue('--reading-tracking')).toBe('0.07em');
    expect(readTypography()).toEqual(initial);
    choose('保存');
    expect(readTypography()).toEqual({
        ...initial,
        font: 'serif',
        weight: 'semibold',
        lineHeight: 1.86,
        tracking: 0.07,
        width: 'wide',
    });
});

test('numeric editing clamps input, accepts decimals and lets Escape discard just the number', async () => {
    render(<Preview />);
    await act(async () => {});
    const set = (label: string, value: string, key = 'Enter') => {
        const input = screen.getByLabelText(label + '数值');
        input.focus();
        fireEvent.change(input, { target: { value } });
        fireEvent.keyDown(input, { key });
        return (screen.getByLabelText(label) as HTMLInputElement).value;
    };
    expect(set('行距', '1.83')).toBe('1.83');
    expect(set('行距', '1.9', 'Escape')).toBe('1.83');
    expect(set('正文字号', '99')).toBe('22');
    expect(set('字距', '0.028')).toBe('0.03');
    fireEvent.doubleClick(screen.getByLabelText('行距'));
    expect((screen.getByLabelText('行距') as HTMLInputElement).value).toBe('1.72');
});

test('malformed and legacy typography keeps the default values of missing fields', () => {
    localStorage.setItem('qiushui-treehole-typography', '{"size":15,"font":"browser"}');
    expect(readTypography()).toEqual({ ...defaultTypography, font: 'browser', size: 15 });
    localStorage.setItem(
        'qiushui-treehole-typography',
        '{"size":30,"font":"__proto__","weight":2,"lineHeight":4,"tracking":-1,"width":"auto"}',
    );
    expect(readTypography()).toEqual(defaultTypography);
});
