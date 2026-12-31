import {
    AwardRegular,
    Delete2Regular,
    HashtagRegular,
    Loading3Regular,
    PicRegular,
    SendRegular,
} from '../../components/icons';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { publishHole } from '../../api';
import type { Hole, PostingIdentity, TagNode } from '../../types';
import { IconButton } from '../../components/IconButton';
import { TagPicker } from '../tags/TagMenus';
import { ComposerInput } from './ComposerInput';
import { PostingIdentityControls } from './PostingIdentityControls';
import { useComposerDraft } from './useComposerDraft';
import { ICON_SIZE } from '../../components/iconSizes';

const HOLE_PLACEHOLDERS = ['分享此刻的想法…', '今天想聊点什么？', '写下想分享的事…'] as const;
const DEFAULT_BOUNTY = { enabled: false, cost: '1' };

export function Composer({
    tags,
    identities,
    onPublished,
    onNotice,
}: {
    tags: TagNode[];
    identities: PostingIdentity[];
    onPublished: (hole: Hole) => void;
    onNotice: (message: string) => void;
}) {
    const {
        text,
        setText,
        image,
        setImage,
        previewUrl,
        exclusiveId,
        setExclusiveId,
        identityTypes,
        setIdentityTypes,
        busy,
        setBusy,
        imageInput,
        buildIdentity,
        prepareImage,
        resetDraft,
    } = useComposerDraft(identities, { persist: true });
    const [label, setLabel] = useState<number | undefined>();
    const [bounty, setBounty] = useState(DEFAULT_BOUNTY);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const trimmed = text.trim();
        if ((!trimmed && !image) || busy) return;
        const rewardCost = bounty.enabled ? Number(bounty.cost) : undefined;
        if (rewardCost !== undefined && (!Number.isSafeInteger(rewardCost) || rewardCost < 1)) {
            onNotice('请输入大于 0 的整数树叶数');
            return;
        }
        setBusy(true);
        try {
            const upload = await prepareImage();
            const hole = await publishHole(trimmed, label, upload, buildIdentity(), rewardCost);
            onPublished(hole);
            resetDraft();
            setLabel((current) => (current === label ? undefined : current));
            setBounty((current) => (current === bounty ? DEFAULT_BOUNTY : current));
            onNotice('发布成功');
        } catch (nextError) {
            onNotice(nextError instanceof Error ? nextError.message : '发布失败');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="composer glass-surface" onSubmit={submit} aria-busy={busy}>
            <ComposerInput
                value={text}
                onChange={setText}
                placeholders={HOLE_PLACEHOLDERS}
                aria-label="树洞内容"
                maxLength={5000}
            />
            {image && (
                <div className="composer-attachment">
                    <img src={previewUrl || undefined} alt="待发布图片预览" />
                    <span>{image.name}</span>
                    <IconButton label="移除图片" onClick={() => setImage(undefined)}>
                        <Delete2Regular size={ICON_SIZE.action} />
                    </IconButton>
                </div>
            )}
            {bounty.enabled && (
                <div className="composer-bounty-options">
                    <label htmlFor="composer-reward-cost">
                        <AwardRegular size={ICON_SIZE.chrome} aria-hidden="true" />
                        悬赏
                    </label>
                    <input
                        id="composer-reward-cost"
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={bounty.cost}
                        onChange={(event) => setBounty({ ...bounty, cost: event.target.value })}
                        aria-label="悬赏树叶数"
                        aria-describedby="composer-reward-note"
                    />
                    <span>树叶</span>
                    <small id="composer-reward-note">
                        发布后立即扣除，未采纳或删除均不返还。可用数额以账户余额为准。
                    </small>
                </div>
            )}
            <div className="composer-footer">
                <div className="composer-tools">
                    <div className="post-tools">
                        <TagPicker
                            tags={tags}
                            value={label}
                            onChange={setLabel}
                            icon={<HashtagRegular size={ICON_SIZE.action} />}
                            placeholder="标签"
                            emptyLabel="不添加标签"
                            ariaLabel="发布标签"
                            className="composer-tag-picker"
                        />
                        <button
                            type="button"
                            className="composer-tool"
                            aria-label="图片"
                            title="添加图片"
                            onClick={() => imageInput.ref.current?.click()}
                        >
                            <PicRegular size={ICON_SIZE.action} />
                            <span>图片</span>
                        </button>
                        <button
                            type="button"
                            className={`composer-tool ${bounty.enabled ? 'active' : ''}`}
                            aria-pressed={bounty.enabled}
                            aria-label="悬赏"
                            title={bounty.enabled ? '取消悬赏' : '发布悬赏树洞'}
                            onClick={() =>
                                setBounty((current) => ({ ...current, enabled: !current.enabled }))
                            }
                        >
                            <AwardRegular size={ICON_SIZE.action} aria-hidden="true" />
                            <span>悬赏</span>
                        </button>
                        <input {...imageInput} />
                    </div>
                    <PostingIdentityControls
                        identities={identities}
                        exclusiveId={exclusiveId}
                        identityTypes={identityTypes}
                        onExclusiveIdChange={setExclusiveId}
                        onIdentityTypesChange={setIdentityTypes}
                        onNotice={onNotice}
                    />
                </div>
                <div className="composer-submit-area">
                    {text.length > 0 && <span>{text.length}/5000</span>}
                    <button
                        type="submit"
                        className="primary-button"
                        disabled={busy || (!text.trim() && !image)}
                    >
                        {busy ? (
                            <Loading3Regular className="spin" size={ICON_SIZE.action} />
                        ) : (
                            <SendRegular size={ICON_SIZE.action} />
                        )}
                        {busy ? '发布中…' : '发布'}
                    </button>
                </div>
            </div>
        </form>
    );
}
