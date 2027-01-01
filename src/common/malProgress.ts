// Copyright (C) 2017-2026 Smart code 203358507

// How many episodes the user has watched according to MyAnimeList, from their MAL add-on.
// The whole list is loaded once and shared by every screen.

import { useEffect, useRef, useSyncExternalStore } from 'react';

const ADDON_ID = 'com.sagetendo.mal-stremio-addon';
const MANIFEST_PATH = /\/manifest\.json$/;
const DETAILS_ID = /\/detail\/[^/]+\/([^/?]+)/;
const MAL_POSTER = /^https?:\/\/[^/]*\bmyanimelist\.net\//;
// The add-on looks up some IDs in the background; ask again for the rest.
const PENDING_DELAY = 5000;
const PENDING_RETRIES = 6;
const STALE_AFTER = 5 * 60 * 1000;

export type MalEntry = {
    malId: number,
    imdbId: string | null,
    title: string,
    // "all": one entry for every season. Null: not known.
    season: number | 'all' | null,
    // Episode N of the entry is episode N + offset of the season.
    offset: number,
    watched: number,
    // Null while MAL doesn't know it yet.
    total: number | null,
    status: string | null,
    updatedAt: string | null,
};

const NO_ENTRIES: MalEntry[] = [];

let source: string | null = null;
let entries: MalEntry[] = NO_ENTRIES;
let loadedAt = 0;
let request = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const setEntries = (next: MalEntry[]) => {
    entries = next;
    listeners.forEach((listener) => listener());
};

const load = async (retries = PENDING_RETRIES) => {
    clearTimeout(retryTimer);
    request += 1;
    const current = request;
    if (source === null) return;
    try {
        const response = await fetch(`${source}/progress.json`);
        if (!response.ok) return;
        const data = await response.json();
        if (current !== request || !Array.isArray(data?.entries)) return;
        loadedAt = Date.now();
        setEntries(data.entries);
        if (data.pending > 0 && retries > 0) {
            retryTimer = setTimeout(() => load(retries - 1), PENDING_DELAY);
        }
    } catch {
        // Offline, or an add-on without progress: keep what is there.
    }
};

const setSource = (next: string | null) => {
    if (next === source) return;
    source = next;
    loadedAt = 0;
    if (entries.length > 0) setEntries(NO_ENTRIES);
    load();
};

// Mounted once in the app.
export const useMalProgressLoader = (addons: Addon[], path: string) => {
    const transportUrl = addons.find(({ manifest }) => manifest.id === ADDON_ID)?.transportUrl;
    const playing = path.startsWith('/player');
    const wasPlaying = useRef(playing);

    useEffect(() => {
        setSource(transportUrl && MANIFEST_PATH.test(transportUrl) ? transportUrl.replace(MANIFEST_PATH, '') : null);
    }, [transportUrl]);

    // The add-on marks an episode on MAL while it plays.
    useEffect(() => {
        if (wasPlaying.current && !playing) load();
        wasPlaying.current = playing;
    }, [playing]);

    useEffect(() => {
        const onFocus = () => {
            if (Date.now() - loadedAt > STALE_AFTER) load();
        };
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, []);
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

export const useMalEntries = () => useSyncExternalStore(subscribe, () => entries);

export const idFromHref = (href: string | null | undefined): string | null => {
    const match = typeof href === 'string' ? DETAILS_ID.exec(href) : null;
    return match ? decodeURIComponent(match[1]) : null;
};

// Films have nothing to count.
const entriesOf = (list: MalEntry[], id: string) => list.filter((entry) => (
    entry.total !== 1 && (id.startsWith('tt') ? entry.imdbId === id : id === `mal:${entry.malId}`)
));

const normalize = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// A poster stands for a whole show, but MAL counts each season on its own.
export const progressOfTitle = (list: MalEntry[], id: string, name?: string | null, poster?: unknown): MalEntry | null => {
    const shows = entriesOf(list, id);
    if (shows.length < 2) return shows[0] ?? null;

    // A title that names the season. Season 1 is mostly called like the show
    // itself, so there only the add-on's own posters count as naming it.
    const named = name ? shows.filter((entry) => normalize(entry.title) === normalize(name)) : [];
    const fromMal = typeof poster === 'string' && MAL_POSTER.test(poster);
    if (named.length === 1 && (fromMal || (named[0].season !== 1 && named[0].season !== 'all'))) return named[0];

    // Otherwise the season being watched, then the newest. Spin-offs come last.
    const rank = (entry: MalEntry) => (entry.status === 'watching' ? 2 : 0) + (entry.season !== null ? 1 : 0);
    return shows.reduce((best, entry) => {
        const difference = rank(entry) - rank(best) || (Date.parse(entry.updatedAt ?? '') || 0) - (Date.parse(best.updatedAt ?? '') || 0);
        return difference > 0 ? entry : best;
    });
};

// The entry that holds this very episode, or null when that isn't certain.
export const progressOfEpisode = (list: MalEntry[], id: string, season: number | null, episode: number | null): MalEntry | null => {
    const shows = entriesOf(list, id);
    if (id.startsWith('mal:')) return shows[0] ?? null;
    if (season === null || episode === null || season < 1) return null;

    const inSeason = shows.filter((entry) => entry.season === season && entry.offset < episode);
    if (inSeason.length === 0) return shows.find((entry) => entry.season === 'all') ?? null;

    const offset = Math.max(...inSeason.map((entry) => entry.offset));
    const parts = inSeason.filter((entry) => entry.offset === offset);
    if (parts.length !== 1) return null;
    const [part] = parts;
    return part.total !== null && episode > part.offset + part.total ? null : part;
};
