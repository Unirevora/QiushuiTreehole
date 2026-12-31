import { useContext, useState } from 'react';
import { MobileLayout } from '../../lib/useMediaQuery';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { PreferenceChoices } from './PreferenceChoices';
import { SettingsDialog } from './SettingsDialog';
import { defaultBrowsing, type useBrowsingPreferences } from './useBrowsingPreferences';

const feedOptions = [
    ['showComposer', '显示首页发帖框', '关闭后仍可点刷新旁的加号发帖'],
    ['showBackToTop', '显示「回到顶部」按钮'],
    ['showTags', '显示树洞标签'],
] as const;

const threadOptions = [
    ['highlightOwner', '洞主回复高亮'],
    ['showNicknames', '个性昵称'],
    ['showActions', '回复与举报按钮'],
] as const;

export function BrowsingDialog({
    preferences,
    commentViewMode,
    close,
    save,
}: ReturnType<typeof useBrowsingPreferences> & { close: () => void }) {
    const [draft, setDraft] = useState(preferences);
    const mobile = useContext(MobileLayout);
    const [inline, setInline] = useState(commentViewMode === 'inline');
    const mode = inline ? 'inline' : 'modal';
    const changed = JSON.stringify(preferences) !== JSON.stringify(draft);
    return (
        <SettingsDialog
            title="浏览与交互"
            titleId="browsing-title"
            closeLabel="关闭浏览与交互"
            onClose={close}
            saveActions={{
                dirty: changed || mode !== commentViewMode,
                onReset: () => {
                    setDraft(defaultBrowsing);
                    setInline(false);
                },
                onSave: () => save(changed ? draft : preferences, mode),
            }}
        >
            <div className="preference-stack browsing-settings">
                <fieldset className="preference-fieldset">
                    <legend>首页信息流</legend>
                    <div className="preference-switch-list">
                        <PreferenceChoices
                            compact
                            label="信息流密度"
                            value={draft.density}
                            options={[
                                ['compact', '紧凑'],
                                ['standard', '标准'],
                                ['relaxed', '舒展'],
                            ]}
                            onChange={(density) => setDraft({ ...draft, density })}
                        />
                        <PreferenceChoices
                            compact
                            label="长文折叠"
                            value={draft.collapsedLines}
                            options={[
                                [4, '4 行'],
                                [8, '8 行'],
                                [12, '12 行'],
                                ['full', '全文'],
                            ]}
                            onChange={(collapsedLines) => setDraft({ ...draft, collapsedLines })}
                        />
                        {feedOptions.map(([key, title, help]) => (
                            <ToggleSwitch
                                key={key}
                                checked={draft[key]}
                                onChange={(checked) => setDraft({ ...draft, [key]: checked })}
                            >
                                <span>
                                    {mobile && key === 'showComposer' ? '宽屏显示首页发帖框' : title}
                                    {help && <small>{mobile ? '手机上点底栏中间的加号发帖' : help}</small>}
                                </span>
                            </ToggleSwitch>
                        ))}
                    </div>
                </fieldset>
                <fieldset className="preference-fieldset">
                    <legend>评论</legend>
                    <div className="preference-switch-list">
                        <PreferenceChoices
                            compact
                            label="展示方式"
                            value={inline}
                            options={[
                                [false, '悬浮窗口'],
                                [true, '行内展开'],
                            ]}
                            onChange={setInline}
                        />
                        <PreferenceChoices
                            compact
                            label="默认排序"
                            value={draft.thread.defaultSort}
                            options={[
                                ['asc', '最早'],
                                ['desc', '最新'],
                                ['last', '记住上次'],
                            ]}
                            onChange={(defaultSort) =>
                                setDraft({ ...draft, thread: { ...draft.thread, defaultSort } })
                            }
                        />
                        <ToggleSwitch
                            checked={draft.openCommentsOnCardClick}
                            onChange={(openCommentsOnCardClick) =>
                                setDraft({ ...draft, openCommentsOnCardClick })
                            }
                        >
                            点击正文打开评论
                        </ToggleSwitch>
                        {threadOptions.map(([key, label]) => (
                            <ToggleSwitch
                                key={key}
                                checked={draft.thread[key]}
                                onChange={(checked) =>
                                    setDraft({ ...draft, thread: { ...draft.thread, [key]: checked } })
                                }
                            >
                                {label}
                            </ToggleSwitch>
                        ))}
                    </div>
                </fieldset>
                <fieldset className="preference-fieldset">
                    <legend>图片与加载</legend>
                    <div className="preference-switch-list">
                        <PreferenceChoices
                            compact
                            label="首页图片样式"
                            value={draft.imageLayout}
                            options={[
                                ['tiles', '平铺'],
                                ['album', '相册'],
                            ]}
                            onChange={(imageLayout) => setDraft({ ...draft, imageLayout })}
                        />
                        <ToggleSwitch
                            checked={draft.manualImages}
                            onChange={(manualImages) => setDraft({ ...draft, manualImages })}
                        >
                            <span>
                                点击后加载图片<small>节省流量，适用于树洞、引用和评论配图</small>
                            </span>
                        </ToggleSwitch>
                    </div>
                </fieldset>
            </div>
        </SettingsDialog>
    );
}
