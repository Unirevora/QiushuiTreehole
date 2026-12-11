import { PkuEmblem } from '../../components/PkuEmblem';

export function AboutIdentity() {
    return (
        <header className="about-identity">
            <PkuEmblem />
            <strong className="about-identity-title">秋水。</strong>
            <p className="about-identity-project">
                <span lang="en">QiushuiTreehole</span>
                <span>版本 {__APP_VERSION__}</span>
            </p>
            <p className="about-identity-credit">
                <span lang="en">Designed by</span>{' '}
                <a href="https://github.com/Unirevora" target="_blank" rel="noreferrer">
                    澹台枕流
                </a>
            </p>
        </header>
    );
}
