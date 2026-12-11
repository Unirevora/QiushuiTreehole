import { ArrowRightUpRegular, Refresh3Regular } from '@mingcute/react/core-regular';
import { ICON_SIZE } from '../../components/iconSizes';
import { useReleaseUpdate } from './useReleaseUpdate';

export function AboutReleaseCheck() {
    const { state, check } = useReleaseUpdate();
    const checking = state.status === 'checking';

    return (
        <div className="about-update">
            <button
                className="secondary-button"
                type="button"
                disabled={checking}
                onClick={() => void check()}
            >
                <Refresh3Regular size={ICON_SIZE.menu} className={checking ? 'spin' : undefined} />
                检查更新
            </button>
            <div className="preference-help" role="status">
                {checking && '正在检查…'}
                {state.status === 'failed' && '暂时无法检查更新，请稍后重试。'}
                {state.status === 'ready' &&
                    (state.installUrl ? (
                        <>
                            发现 v{state.version}。
                            <a href={state.installUrl} target="_blank" rel="noreferrer">
                                安装更新
                                <ArrowRightUpRegular size={ICON_SIZE.inline} />
                            </a>
                        </>
                    ) : (
                        `暂无更新，最新发行版为 v${state.version}。`
                    ))}
            </div>
        </div>
    );
}
