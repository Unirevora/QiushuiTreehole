import { TextWithHoleIds } from '../../components/HoleId';

const facts = [
    ['界面', '秋水是北大树洞的第三方界面，只改变浏览器中的页面外观。'],
    ['登录', '沿用浏览器中的树洞登录状态，不记录或导出 Token。'],
    ['数据', '发帖、评论和点赞直接发往树洞，不经过第三方服务器。'],
    ['存储', '外观和背景保存在本机浏览器，屏蔽词同步到树洞账号。'],
];

const examples = [
    ['关键词搜索', '未名湖'],
    ['匹配任一关键词', '未名湖 | 博雅塔'],
    ['排除关键词', '教材 -:求购'],
    ['排除完整短语', '课程 -:"Data Science"'],
    ['按洞号搜索', '#39403877'],
];

export function AboutDetails({ search }: { search: boolean }) {
    return (
        <div className="about-details">
            <dl className={search ? 'about-syntax' : 'about-facts'}>
                {(search ? examples : facts).map(([label, text]) => (
                    <div key={label}>
                        <dt>{label}</dt>
                        <dd>
                            {search ? (
                                <code>
                                    <TextWithHoleIds text={text} />
                                </code>
                            ) : (
                                text
                            )}
                        </dd>
                    </div>
                ))}
            </dl>
            {search && (
                <p className="preference-help">
                    搜索条件可以组合使用。按 <kbd>/</kbd> 聚焦搜索框，最近 8 条搜索记录保存在本地。
                </p>
            )}
        </div>
    );
}
