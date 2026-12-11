import { AwardFilled } from '@mingcute/react/core-filled';
import { AwardRegular } from '@mingcute/react/core-regular';
import { ICON_SIZE } from './iconSizes';
import { PostBanner } from './PostBanner';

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
        <PostBanner
            className="bounty-summary"
            icon={
                bestAnswer ? (
                    <AwardFilled size={ICON_SIZE.chrome} />
                ) : (
                    <AwardRegular size={ICON_SIZE.chrome} />
                )
            }
        >
            <strong>{title}</strong>
            {detail && <small>{detail}</small>}
        </PostBanner>
    );
}
