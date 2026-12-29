import { useCallback, useEffect, useReducer, useState } from 'react';
import { fetchPostingIdentities } from '../../api';
import type { PostingIdentity } from '../../types';

export function usePostingIdentities() {
    const [postingIdentities, setPostingIdentities] = useState<PostingIdentity[]>([]);
    const [identitiesLoading, setIdentitiesLoading] = useState(true);
    const [identitiesError, setIdentitiesError] = useState('');
    const [mineIdentityId, setMineIdentityId] = useState<number>();
    const mineIdentity =
        postingIdentities.find((identity) => identity.id === mineIdentityId) ?? postingIdentities[0];

    // A retry must restart the request even while the previous one is still loading.
    const [revision, refreshPostingIdentities] = useReducer((value: number) => value + 1, 0);
    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        setIdentitiesLoading(true);
        setIdentitiesError('');
        void fetchPostingIdentities(signal)
            .then((items) => {
                if (!signal.aborted) setPostingIdentities(items);
            })
            .catch((error) => {
                if (!signal.aborted)
                    setIdentitiesError(error instanceof Error ? error.message : '读取昵称失败');
            })
            .finally(() => {
                if (!signal.aborted) setIdentitiesLoading(false);
            });
        return () => controller.abort();
    }, [revision]);

    const selectMineIdentity = useCallback(
        (id: number) => {
            if (id === mineIdentity?.id || !postingIdentities.some((identity) => identity.id === id)) return;
            setMineIdentityId(id);
        },
        [mineIdentity?.id, postingIdentities],
    );

    return {
        postingIdentities,
        identitiesLoading,
        identitiesError,
        refreshPostingIdentities,
        mineIdentity,
        selectMineIdentity,
    };
}
