import { railSelection } from '../components/SegmentedControl';
import { destinations, FeedNavigationButtons } from './FeedNavigationButtons';
import { memo } from 'react';
import { isDemo } from '../api';
import { AccountMenu } from '../features/account/AccountMenu';
import type { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import type { FeedMode, PostingIdentity } from '../types';
import { SideTools, type SideToolsProps } from './SideTools';
import { ICON_SIZE } from '../components/iconSizes';

export interface LeftRailProps {
    mode: FeedMode;
    mobileMenuOpen: boolean;
    accountMenuOpen: boolean;
    accountState: ReturnType<typeof useTreeholeAccount>;
    postingIdentities: PostingIdentity[];
    identitiesLoading: boolean;
    identitiesError: string;
    compactSideTools: boolean;
    sideTools: Omit<SideToolsProps, 'tagMenuPlacement'>;
    onAccountMenuOpenChange: (open: boolean) => void;
    onNotice: (message: string) => void;
    onOpenScores: () => void;
    onGoHome: () => void;
    onSwitchMode: (nextMode: FeedMode, bookmarkId?: number) => void;
}

export const LeftRail = memo(function LeftRail({
    mode,
    mobileMenuOpen,
    accountMenuOpen,
    accountState,
    postingIdentities,
    identitiesLoading,
    identitiesError,
    compactSideTools,
    sideTools,
    onAccountMenuOpenChange,
    onNotice,
    onOpenScores,
    onGoHome,
    onSwitchMode,
}: LeftRailProps) {
    return (
        <aside
            className={`left-rail ${mobileMenuOpen ? 'mobile-open' : ''} glass-surface`}
            onClick={(event) => event.stopPropagation()}
        >
            <div className="left-rail-content">
                <AccountMenu
                    open={accountMenuOpen}
                    state={accountState}
                    onNotice={onNotice}
                    identities={postingIdentities}
                    identitiesLoading={identitiesLoading}
                    identitiesError={identitiesError}
                    onOpenChange={onAccountMenuOpenChange}
                    onOpenScores={onOpenScores}
                />
                <nav
                    className="rail-selection"
                    style={railSelection(destinations.findIndex((item) => item.mode === mode))}
                    aria-label="主导航"
                >
                    <FeedNavigationButtons
                        mode={mode}
                        iconSize={ICON_SIZE.navigation}
                        onSwitchMode={(next) => (next === 'latest' ? onGoHome() : onSwitchMode(next))}
                    />
                </nav>
                {compactSideTools && (
                    <div className="rail-context-tools" aria-label="内容管理">
                        <SideTools {...sideTools} tagMenuPlacement="right" />
                    </div>
                )}
                <div className="rail-footer">
                    <span className="rail-connection">
                        <span className="status-dot" />
                        {isDemo ? '本地预览' : '已连接树洞'}
                    </span>
                    <a className="rail-credit" href="https://github.com/zhuozhiyongde/Treehole-Art">
                        基于 Treehole-Art · Arthals
                    </a>
                </div>
            </div>
        </aside>
    );
});
