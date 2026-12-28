// Copyright (C) 2017-2026 Smart code 203358507

// Syncs BetterStremio's own settings through the Stremio account.
//
// Stremio's API has no place for custom data, so the settings are stored as
// JSON in the name of one hidden library item:
// - type "other": Stremio apps never upload "other" items, so no app overwrites it;
// - removed: it never shows in any Library, Continue Watching or Calendar.
// Stremio apps may download it into their local library; that's harmless.
//
// The newest copy wins, by modification time, like Stremio's own library sync.

import { useEffect } from 'react';

const API_URL = 'https://api.strem.io/api/';
const ITEM_ID = 'betterstremio:settings';
const META_KEY = 'betterstremio.sync';
const PUSH_DELAY = 2000;
const PULL_INTERVAL = 5 * 60 * 1000;

// Settings that follow the account. Device-only caches stay out.
export const SYNCED_KEYS = [
    'betterstremio.homeLayout',
    'betterstremio.calendarTab',
    'betterstremio.librarySort',
    'betterstremio.libraryFilter',
    'betterstremio.skip',
];

export const SETTINGS_SYNCED_EVENT = 'betterstremio:settings-synced';

type SyncMeta = { uid: string | null, mtime: number };
type Session = { key: string, uid: string };

let session: Session | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;

const readMeta = (): SyncMeta => {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(META_KEY) ?? 'null');
        return parsed && typeof parsed.mtime === 'number' ? parsed : { uid: null, mtime: 0 };
    } catch {
        return { uid: null, mtime: 0 };
    }
};

const writeMeta = (meta: SyncMeta) => {
    try {
        window.localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch {
        // Next change tries again.
    }
};

// Local changes made under another account (or none) don't count for this one.
const localMtime = () => {
    const meta = readMeta();
    return session !== null && meta.uid === session.uid ? meta.mtime : 0;
};

const collect = () => {
    const data: Record<string, string> = {};
    SYNCED_KEYS.forEach((key) => {
        const value = window.localStorage.getItem(key);
        if (value !== null) data[key] = value;
    });
    return data;
};

const callApi = async (method: string, body: object) => {
    const response = await fetch(`${API_URL}${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const json = await response.json();
    if (json?.error) throw new Error(json.error.message ?? 'API error');
    return json?.result;
};

const push = async () => {
    if (session === null) return;
    const mtime = localMtime() || Date.now();
    const time = new Date(mtime).toISOString();
    const item = {
        _id: ITEM_ID,
        name: JSON.stringify({ version: 1, data: collect() }),
        type: 'other',
        poster: null,
        posterShape: 'poster',
        removed: true,
        temp: false,
        _ctime: time,
        _mtime: time,
        state: {
            lastWatched: null,
            timeWatched: 0,
            timeOffset: 0,
            overallTimeWatched: 0,
            timesWatched: 0,
            flaggedWatched: 0,
            duration: 0,
            video_id: null,
            watched: null,
            noNotif: true,
        },
        behaviorHints: {},
    };
    await callApi('datastorePut', { authKey: session.key, collection: 'libraryItem', changes: [item] });
    writeMeta({ uid: session.uid, mtime });
};

const apply = (data: Record<string, unknown>, mtime: number) => {
    SYNCED_KEYS.forEach((key) => {
        const value = data[key];
        if (typeof value === 'string') window.localStorage.setItem(key, value);
        else window.localStorage.removeItem(key);
    });
    if (session !== null) writeMeta({ uid: session.uid, mtime });
    window.dispatchEvent(new Event(SETTINGS_SYNCED_EVENT));
};

// Compare with the account's copy; take it if newer, upload ours if newer.
const sync = async () => {
    if (session === null) return;
    const result = await callApi('datastoreGet', { authKey: session.key, collection: 'libraryItem', ids: [ITEM_ID], all: false });
    const remote = Array.isArray(result) ? result.find((item) => item?._id === ITEM_ID) : undefined;
    const remoteMtime = remote ? Date.parse(remote._mtime) || 0 : 0;
    const local = localMtime();
    if (remote && remoteMtime > local) {
        const parsed = JSON.parse(remote.name);
        if (parsed?.version === 1 && parsed.data && typeof parsed.data === 'object') {
            apply(parsed.data, remoteMtime);
        }
    } else if (local > remoteMtime || (!remote && Object.keys(collect()).length > 0)) {
        await push();
    }
};

const report = (error: unknown) => console.warn('SettingsSync', error);

// Use instead of localStorage.setItem for any of SYNCED_KEYS.
export const setSyncedItem = (key: string, value: string) => {
    window.localStorage.setItem(key, value);
    if (session === null) {
        writeMeta({ uid: readMeta().uid, mtime: Date.now() });
        return;
    }
    writeMeta({ uid: session.uid, mtime: Date.now() });
    if (pushTimer !== null) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
        pushTimer = null;
        push().catch(report);
    }, PUSH_DELAY);
};

// Mounted once in the app: syncs while signed in.
export const useSettingsSync = (authKey: string | null, uid: string | null) => {
    useEffect(() => {
        if (authKey === null || uid === null) {
            session = null;
            return;
        }
        session = { key: authKey, uid };
        const run = () => {
            if (pushTimer === null) sync().catch(report);
        };
        run();
        const interval = setInterval(run, PULL_INTERVAL);
        window.addEventListener('focus', run);
        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', run);
            session = null;
        };
    }, [authKey, uid]);
};
