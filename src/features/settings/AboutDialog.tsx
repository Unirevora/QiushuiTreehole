import { ArrowRightUpRegular, GithubRegular } from '@mingcute/react/core-regular';
import { SettingsDialog } from './SettingsDialog';
import { ICON_SIZE } from '../../components/iconSizes';
import { projectUrl } from '../../lib/releaseUpdate';
import { AboutDetails } from './AboutDetails';
import { AboutIdentity } from './AboutIdentity';
import { AboutReleaseCheck } from './AboutReleaseCheck';

export function AboutDialog({ onClose }: { onClose: () => void }) {
    return (
        <SettingsDialog title="关于" titleId="about-title" closeLabel="关闭关于" onClose={onClose}>
            <div className="preference-stack">
                <AboutIdentity />

                <AboutReleaseCheck />
                <AboutDetails />

                <div className="about-links">
                    <a className="secondary-button" href={projectUrl} target="_blank" rel="noreferrer">
                        <GithubRegular size={ICON_SIZE.menu} />
                        源码
                        <ArrowRightUpRegular size={ICON_SIZE.inline} />
                    </a>
                    <a
                        className="secondary-button"
                        href={`${projectUrl}/issues`}
                        target="_blank"
                        rel="noreferrer"
                    >
                        问题反馈
                        <ArrowRightUpRegular size={ICON_SIZE.inline} />
                    </a>
                    <p className="preference-help">基于 Treehole-Art · GNU GPL v3.0</p>
                </div>
            </div>
        </SettingsDialog>
    );
}
