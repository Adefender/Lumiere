// Copyright (C) 2017-2026 Smart code 203358507

// New episode alerts are the phone app's; the page tells it which shows are in the library.

import { useCallback, useEffect, useState } from 'react';
import { useCore } from 'stremio/core';
import { readLibraryItems } from './libraryStorage';
import { usePlatform } from './Platform';

const FIRST_REPORT = 5000;
const REPORT_DELAY = 3000;

const readFollowedShows = () => readLibraryItems()
    .filter(({ _id, type, removed, state }) => type === 'series' && !removed && /^tt\d+$/.test(_id) && state?.noNotif !== true)
    .map(({ _id, name, poster, state }) => ({ id: _id, name, poster: poster ?? null, lastWatched: Date.parse(state?.lastWatched ?? '') || 0 }));

// Mounted once in the app.
export const useFollowedShowsReport = (uid: string | null) => {
    const { shell } = usePlatform();
    const core = useCore();
    const active = shell.capabilities.episodeAlerts;

    useEffect(() => {
        if (!active) return;
        let last: string | null = null;
        let timer: ReturnType<typeof setTimeout>;
        const report = () => {
            const shows = readFollowedShows();
            const next = JSON.stringify(shows);
            if (next === last) return;
            last = next;
            shell.send('followed-shows', shows);
        };
        const schedule = (delay: number) => {
            clearTimeout(timer);
            timer = setTimeout(report, delay);
        };
        const onCoreEvent = (name: string) => {
            if (name === 'LibraryItemsPushedToStorage') schedule(REPORT_DELAY);
        };
        core.on('event', onCoreEvent);
        schedule(FIRST_REPORT);
        return () => {
            core.off('event', onCoreEvent);
            clearTimeout(timer);
        };
    }, [active, uid]);
};

// Null where the app has no alerts.
const useEpisodeAlerts = (): [boolean | null, () => void] => {
    const { shell } = usePlatform();
    const active = shell.capabilities.episodeAlerts;
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        if (!active) return;
        shell.on('episode-alerts', setEnabled);
        shell.send('episode-alerts');
        return () => shell.off('episode-alerts', setEnabled);
    }, [active]);

    const toggle = useCallback(() => shell.send('episode-alerts', !enabled), [enabled]);
    return [active ? enabled : null, toggle];
};

export default useEpisodeAlerts;
