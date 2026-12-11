import { useCallback, useEffect, useState } from 'react';
import { checkReleaseUpdate } from '../../lib/releaseUpdate';

export type ReleaseUpdateState = {
    status: 'checking' | 'failed' | 'ready';
    version?: string;
    installUrl?: string;
};

let shared: Promise<ReleaseUpdateState> | null = null;

/**
 * The check that runs on entry is shared, so the sidebar and the About window cause
 * one request between them. A manual check always asks again.
 */
function request(fresh: boolean): Promise<ReleaseUpdateState> {
    if (fresh || !shared) {
        shared = checkReleaseUpdate(__APP_VERSION__).then(
            ({ version, installUrl }) => ({ status: 'ready', version, installUrl }),
            (error: unknown) => {
                shared = null;
                throw error;
            },
        );
    }
    return shared;
}

/** Checks GitHub for a newer release on entry and whenever the About window asks. */
export function useReleaseUpdate() {
    const [state, setState] = useState<ReleaseUpdateState>({ status: 'checking' });

    const check = useCallback(async () => {
        setState({ status: 'checking' });
        try {
            setState(await request(true));
        } catch {
            setState({ status: 'failed' });
        }
    }, []);

    useEffect(() => {
        let active = true;
        request(false).then(
            (next) => {
                if (active) setState(next);
            },
            () => {
                if (active) setState({ status: 'failed' });
            },
        );
        return () => {
            active = false;
        };
    }, []);

    return { state, check, updateAvailable: state.status === 'ready' && Boolean(state.installUrl) };
}
