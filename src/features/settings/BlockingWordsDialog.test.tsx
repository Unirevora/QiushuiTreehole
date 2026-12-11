// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { BlockingWordsDialog } from './BlockingWordsDialog';

it('saves pending words along with the existing word list and selected mode', () => {
    const onSave = vi.fn();
    render(
        <BlockingWordsDialog
            words={['未名湖']}
            mode="collapse"
            busy={false}
            onClose={vi.fn()}
            onSave={onSave}
        />,
    );

    fireEvent.change(screen.getByRole('textbox', { name: '新的屏蔽词' }), {
        target: { value: ' 未名湖 | 晚霞 | ' },
    });
    fireEvent.click(screen.getByRole('radio', { name: '彻底隐藏' }));
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    expect(onSave).toHaveBeenCalledWith(['未名湖', '晚霞'], 'hide');
});
