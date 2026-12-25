type Preference =
    | 'theme'
    | 'theme-color'
    | 'typography'
    | 'comment-view'
    | 'browsing'
    | 'search-history'
    | 'blocking-word-mode'
    | 'blocking-words'
    | 'composer-draft';

export function readPreference(preference: Preference, storage: Pick<Storage, 'getItem'> = localStorage) {
    return storage.getItem(`qiushui-treehole-${preference}`) ?? storage.getItem(`treehole-art-${preference}`);
}

export function writePreference(
    preference: Preference,
    value: string,
    storage: Pick<Storage, 'setItem'> = localStorage,
) {
    storage.setItem(`qiushui-treehole-${preference}`, value);
}

export function removePreference(
    preference: Preference,
    storage: Pick<Storage, 'removeItem'> = localStorage,
) {
    storage.removeItem(`qiushui-treehole-${preference}`);
}
