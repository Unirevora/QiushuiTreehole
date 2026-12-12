import { DownRegular } from './icons';
import { ICON_SIZE } from './iconSizes';

export function DropdownCaret() {
    return <DownRegular className="dropdown-caret" size={ICON_SIZE.caret} aria-hidden="true" />;
}
