// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { parseSkipSettings, readSkipSettings, saveSkipSettings, subscribeSkipSettings, type SkipSettings } from './skipTimes';

const useSkipSettings = (): [SkipSettings, (changes: Partial<SkipSettings>) => void] => {
    const stored = useSyncExternalStore(subscribeSkipSettings, readSkipSettings);
    const settings = useMemo(() => parseSkipSettings(stored), [stored]);
    const update = useCallback((changes: Partial<SkipSettings>) => {
        saveSkipSettings({ ...parseSkipSettings(readSkipSettings()), ...changes });
    }, []);
    return [settings, update];
};

export default useSkipSettings;
