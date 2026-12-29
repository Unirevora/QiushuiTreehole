import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { prepareUploadImage } from '../../api';
import {
    clearComposerDraft,
    emptyComposerDraft,
    readComposerDraft,
    writeComposerDraft,
} from '../../lib/draftStore';
import { usePreviewUrl } from '../../lib/mediaResource';
import type { PostingIdentity, PublishIdentityOptions } from '../../types';
import { sanitizeIdentityTypes } from './identityLabels';

const MAX_UPLOAD_BYTES = 1024 * 1024;
const DRAFT_WRITE_DELAY_MS = 300;

export function useComposerDraft(identities: PostingIdentity[], { persist = false } = {}) {
    const [restored] = useState(() => (persist ? readComposerDraft() : { ...emptyComposerDraft }));
    const [text, setText] = useState(restored.text);
    const [image, setImage] = useState<File | undefined>();
    const [exclusiveId, setExclusiveId] = useState(restored.exclusiveId);
    const [identityTypes, setIdentityTypes] = useState(() => sanitizeIdentityTypes(restored.identityTypes));
    const [busy, setBusy] = useState(false);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const previewUrl = usePreviewUrl(image);
    const draftRef = useRef({ text, exclusiveId, identityTypes });
    draftRef.current = { text, exclusiveId, identityTypes };

    useEffect(() => {
        if (!persist) return;
        const timer = window.setTimeout(() => writeComposerDraft(draftRef.current), DRAFT_WRITE_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [exclusiveId, identityTypes, persist, text]);

    // Typing writes on a delay, so the last keystrokes are flushed when the page goes away.
    useEffect(() => {
        if (!persist) return;
        const flush = () => writeComposerDraft(draftRef.current);
        window.addEventListener('pagehide', flush);
        return () => {
            window.removeEventListener('pagehide', flush);
            flush();
        };
    }, [persist]);

    useEffect(() => {
        if (!identities.length) return;
        setExclusiveId((current) =>
            current !== undefined && !identities.some((identity) => identity.id === current)
                ? undefined
                : current,
        );
    }, [identities]);

    const buildIdentity = (): PublishIdentityOptions => ({
        exclusiveId,
        exclusiveName: identities.find((item) => item.id === exclusiveId)?.exclusive_id,
        identityTypes,
    });

    const prepareImage = () =>
        image ? prepareUploadImage(image, MAX_UPLOAD_BYTES) : Promise.resolve(undefined);

    // The submit handler keeps the snapshot it sent. A slow upload must not
    // discard newer edits, including a replacement attachment and its preview.
    const resetDraft = () => {
        setText((current) => (current === text ? '' : current));
        setImage((current) => (current === image ? undefined : current));
        setExclusiveId((current) => (current === exclusiveId ? undefined : current));
        setIdentityTypes((current) => (current === identityTypes ? [] : current));
        const latest = draftRef.current;
        if (
            persist &&
            latest.text === text &&
            latest.exclusiveId === exclusiveId &&
            latest.identityTypes === identityTypes
        ) {
            clearComposerDraft();
        }
    };

    return {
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
        imageInput: {
            ref: imageInputRef,
            className: 'visually-hidden',
            type: 'file',
            tabIndex: -1,
            accept: 'image/jpeg,image/png,image/gif',
            onChange(event: ChangeEvent<HTMLInputElement>) {
                const file = event.currentTarget.files?.[0];
                if (file) setImage(file);
                event.currentTarget.value = '';
            },
        },
        buildIdentity,
        prepareImage,
        resetDraft,
    };
}
