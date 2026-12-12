import { CloseRegular } from './icons';
import type { ComponentProps } from 'react';
import { IconButton } from './IconButton';
import { ICON_SIZE } from './iconSizes';

export function WindowCloseButton({
    className,
    ...props
}: Omit<ComponentProps<typeof IconButton>, 'children'>) {
    return (
        <IconButton {...props} className={className ? `window-close ${className}` : 'window-close'}>
            <CloseRegular size={ICON_SIZE.navigation} />
        </IconButton>
    );
}
