import { ArrowRightUpRegular, Refresh3Regular } from '@mingcute/react/core-regular';
import { useState } from 'react';
import { ICON_SIZE } from '../../components/iconSizes';
import { checkReleaseUpdate } from '../../lib/releaseUpdate';

export function AboutReleaseCheck() {
    const [state, setState] = useState<
        'idle' | 'checking' | 'failed' | Awaited<ReturnType<typeof checkReleaseUpdate>>
    >('idle');

    const check = async () => {
        setState('checking');
        try {
            setState(await checkReleaseUpdate(__APP_VERSION__));
        } catch {
            setState('failed');
        }
    };

    return (
        <div className="about-update">
            <button
                className="secondary-button"
                type="button"
                disabled={state === 'checking'}
                onClick={() => void check()}
            >
                <Refresh3Regular
                    size={ICON_SIZE.menu}
                    className={state === 'checking' ? 'spin' : undefined}
                />
                检查更新
            </button>
            <div className="preference-help" role="status">
                {state === 'checking' && '正在检查…'}
                {state === 'failed' && '暂时无法检查更新，请稍后重试。'}
                {typeof state === 'object' &&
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
