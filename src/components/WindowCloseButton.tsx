import { CloseRegular } from '@mingcute/react/core-regular';
import type { ComponentProps } from 'react';
import { IconButton } from './IconButton';

export function WindowCloseButton({
    className,
    ...props
}: Omit<ComponentProps<typeof IconButton>, 'children'>) {
    return (
        <IconButton {...props} className={className ? `window-close ${className}` : 'window-close'}>
            <CloseRegular size={19} />
        </IconButton>
    );
}
