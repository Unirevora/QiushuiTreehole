import { HeartFilled, MoonRegular, Search2Regular, SunRegular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { PkuEmblem } from '../../components/PkuEmblem';

const post = '在未名湖边看到了今年第一片变黄的叶子。';

function SampleHeading({ tag }: { tag?: boolean }) {
    return (
        <small>
            <b>#39403877</b> · 8 分钟前
            {tag && <span className="sample-tag">日常</span>}
        </small>
    );
}

function ThemePreview() {
    return (
        <div className="theme-color-preview" role="img" aria-label="浅色和深色下的强调色与发布按钮预览">
            {(['light', 'dark'] as const).map((mode) => {
                const Icon = mode === 'light' ? SunRegular : MoonRegular;
                return (
                    <div className={`theme-preview-${mode}`} key={mode}>
                        <PkuEmblem className="theme-preview-emblem" />
                        <strong>
                            <Icon size={ICON_SIZE.action} />
                            {mode === 'light' ? '浅色' : '深色'}
                        </strong>
                        <div className="sample-theme-text">
                            <u>#39403877</u>
                            <mark>未名湖</mark>
                        </div>
                        <div className="theme-preview-actions">
                            <span>发布</span>
                            <HeartFilled size={ICON_SIZE.action} />
                            24
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/** These samples have no live requests, links, composer state or focusable children. */
export function PreferencePreview({ variant }: { variant: 'background' | 'theme' | 'reading' }) {
    if (variant === 'theme') return <ThemePreview />;
    if (variant === 'background')
        return (
            <div className="background-sample" aria-hidden="true">
                <div className="sample-search glass-surface">
                    搜索树洞
                    <span className="search-submit">
                        <Search2Regular size={ICON_SIZE.caret} />
                    </span>
                </div>
                <div className="sample-post glass-surface">
                    <SampleHeading />
                    {post}
                </div>
            </div>
        );
    return (
        <div className="reading-sample" role="group" aria-label="正文预览">
            <SampleHeading tag />
            <div className="sample-body">{post}</div>
            <div className="quoted-hole sample-quote">
                万卷诗书堪用世，一塔湖图总故乡。
                <br />
                Where my heart finds peace, there is my home.
            </div>
            <div className="sample-body sample-response">
                <b>Alice</b> 晚上绕湖一圈，正好。
            </div>
        </div>
    );
}
