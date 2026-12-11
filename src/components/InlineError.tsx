import { InformationRegular } from '@mingcute/react/core-regular';
import { TextWithHoleIds } from './HoleId';
import { ICON_SIZE } from './iconSizes';

/** The single inline error row, so every list that can fail to load reports it the same way. */
export function InlineError({ message }: { message: string }) {
    return (
        <div className="inline-error">
            <InformationRegular size={ICON_SIZE.chrome} />
            <span>
                <TextWithHoleIds text={message} />
            </span>
        </div>
    );
}
