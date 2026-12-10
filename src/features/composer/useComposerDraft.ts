import { useEffect, useRef, useState } from 'react';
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

export function useComposerDraft(identities: PostingIdentity[], { persist = false } = {}) {
    const [restored] = useState(() => (persist ? readComposerDraft() : { ...emptyComposerDraft }));
    const [text, setText] = useState(restored.text);
    const [image, setImage] = useState<File | undefined>();
    const [exclusiveId, setExclusiveId] = useState(restored.exclusiveId);
    const [identityTypes, setIdentityTypes] = useState(() => sanitizeIdentityTypes(restored.identityTypes));
    const [busy, setBusy] = useState(false);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const previewUrl = usePreviewUrl(image);

    useEffect(() => {
        if (!persist) return;
        writeComposerDraft({ text, exclusiveId, identityTypes });
    }, [exclusiveId, identityTypes, persist, text]);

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

    const resetDraft = () => {
        setText('');
        setImage(undefined);
        setExclusiveId(undefined);
        setIdentityTypes([]);
        if (persist) clearComposerDraft();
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
        imageInputRef,
        buildIdentity,
        prepareImage,
        resetDraft,
    };
}
