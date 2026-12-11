import { InformationRegular } from '@mingcute/react/core-regular';
import { TextWithHoleIds } from '../../components/HoleId';
import { ICON_SIZE } from '../../components/iconSizes';

const searchSyntax = [
    { query: '关键词', label: '普通搜索' },
    { query: 'A | B', label: '或搜索' },
    { query: '-:关键词', label: '排除结果' },
    { query: '-:"完整短语"', label: '排除短语' },
    { query: '#39403877', label: '按洞号搜索' },
];

export function AboutDetails() {
    return (
        <div className="preference-stack">
            <section className="preference-section about-overview" aria-label="使用说明">
                <p className="about-intro">北大树洞的第三方界面，只替换浏览器里的页面外观。</p>
                <dl className="about-facts">
                    <div>
                        <dt>登录</dt>
                        <dd>复用浏览器已有的树洞登录状态，不记录、不导出 Token。</dd>
                    </div>
                    <div>
                        <dt>数据</dt>
                        <dd>发帖、评论、点赞直接发给树洞，不经过第三方服务器。</dd>
                    </div>
                    <div>
                        <dt>存储</dt>
                        <dd>外观与背景保存在此浏览器，屏蔽词同步到树洞账号。</dd>
                    </div>
                </dl>
            </section>

            <section className="preference-section about-syntax" aria-labelledby="about-syntax-title">
                <h3 id="about-syntax-title" className="preference-label">
                    搜索语法
                </h3>
                <div className="about-syntax-list">
                    {searchSyntax.map(({ query, label }) => (
                        <div key={query}>
                            <code>
                                <TextWithHoleIds text={query} />
                            </code>
                            <span>{label}</span>
                        </div>
                    ))}
                </div>
                <p className="preference-help">
                    <InformationRegular size={ICON_SIZE.compact} />
                    语法可以组合使用；按 <kbd>/</kbd> 聚焦搜索框，最近 8 条搜索保存在本地。
                </p>
            </section>
        </div>
    );
}
