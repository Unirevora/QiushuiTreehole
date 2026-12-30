import { ArrowRightUpRegular, GithubRegular, Message3Regular, Refresh3Regular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { latestDownload, projectUrl } from '../../lib/releaseUpdate';
import { useReleaseUpdate } from './useReleaseUpdate';

export function AboutActions() {
    const { state, check } = useReleaseUpdate();
    const checking = state.status === 'checking';
    return (
        <div className="about-actions">
            <div role="group" aria-label="项目操作">
                {import.meta.env.MODE !== 'android' && (
                    <button type="button" disabled={checking} onClick={() => void check()}>
                        <Refresh3Regular size={ICON_SIZE.action} className={checking ? 'spin' : undefined} />
                        检查更新
                    </button>
                )}
                <a href={projectUrl} target="_blank" rel="noreferrer">
                    <GithubRegular size={ICON_SIZE.action} />
                    项目源码
                </a>
                <a href={`${projectUrl}/issues`} target="_blank" rel="noreferrer">
                    <Message3Regular size={ICON_SIZE.action} />
                    问题反馈
                </a>
            </div>
            <div className="about-update" role="status">
                {import.meta.env.MODE === 'android'
                    ? 'Android 试用版 · 请通过安装包更新'
                    : checking && '正在检查更新…'}
                {state.status === 'failed' && (
                    <>
                        {state.error}
                        <a href={latestDownload} target="_blank" rel="noreferrer">
                            下载最新版
                        </a>
                    </>
                )}
                {state.status === 'ready' &&
                    (state.installUrl ? (
                        <>
                            新版本 v{state.version} 可用
                            <a href={state.installUrl} target="_blank" rel="noreferrer">
                                安装更新 <ArrowRightUpRegular size={ICON_SIZE.inline} />
                            </a>
                        </>
                    ) : (
                        <>
                            暂无更新 <span aria-hidden="true">·</span> 最新发行版 v{state.version}
                        </>
                    ))}
            </div>
        </div>
    );
}
