type Preference =
    | 'theme'
    | 'theme-color'
    | 'recent-theme-colors'
    | 'background-effects'
    | 'typography'
    | 'comment-view'
    | 'comment-sort'
    | 'browsing'
    | 'search-history'
    | 'blocking-word-mode'
    | 'content-filter'
    | 'blocking-words'
    | 'composer-draft';

function preferenceKey(name: Preference) {
    // The effects key predates the namespaced preferences.
    return name === 'background-effects' ? 'qiushui-background-effects' : `qiushui-treehole-${name}`;
}

export function readPreference(preference: Preference, storage?: Pick<Storage, 'getItem'>) {
    try {
        // Browsers can deny access to the storage getter itself, before getItem runs.
        const source = storage ?? localStorage;
        return source.getItem(preferenceKey(preference)) ?? source.getItem(`treehole-art-${preference}`);
    } catch {
        return null;
    }
}

/** Explicit preference saves must propagate failures to SettingsDialog for retry. */
export function writePreference(
    preference: Preference,
    value: string,
    storage: Pick<Storage, 'setItem'> = localStorage,
) {
    storage.setItem(preferenceKey(preference), value);
}

/** For a two-part save, undo only our local write if the second operation fails. */
export function stagePreference(preference: Preference, value: string) {
    const key = preferenceKey(preference);
    const previous = localStorage.getItem(key);
    localStorage.setItem(key, value);
    return () => {
        if (localStorage.getItem(key) !== value) return;
        if (previous === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous);
    };
}

/** Automatic writes must not interrupt rendering, page teardown or a completed post. */
export function tryWritePreference(
    preference: Preference,
    value: string,
    storage?: Pick<Storage, 'setItem'>,
) {
    try {
        writePreference(preference, value, storage);
        return true;
    } catch {
        return false;
    }
}

export function tryRemovePreference(
    preference: Preference,
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
) {
    try {
        const source = storage ?? localStorage;
        // Mask a legacy value without deleting another installation's data.
        if (source.getItem(`treehole-art-${preference}`) !== null) writePreference(preference, '', source);
        else source.removeItem(preferenceKey(preference));
        return true;
    } catch {
        return false;
    }
}
