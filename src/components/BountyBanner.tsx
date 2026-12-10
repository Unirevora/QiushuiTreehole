import { AwardFilled } from '@mingcute/react/core-filled';
import { AwardRegular } from '@mingcute/react/core-regular';

export function BountyBanner({
    title,
    detail,
    bestAnswer = false,
}: {
    title: string;
    detail?: string;
    bestAnswer?: boolean;
}) {
    return (
        <div className="bounty-summary">
            {bestAnswer ? <AwardFilled size={18} /> : <AwardRegular size={18} />}
            <span>
                <strong>{title}</strong>
                {detail && <small>{detail}</small>}
            </span>
        </div>
    );
}
