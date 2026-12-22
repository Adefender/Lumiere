// Copyright (C) 2017-2026 Smart code 203358507

// Search, sort and filter for the Library page, on top of the core's model.
// The core only sorts six ways and pages 100 items at a time, so this loads
// every page and does the rest here.

import { useEffect, useMemo, useState } from 'react';
import { setSyncedItem } from 'stremio/common/settingsSync';

export type SortKey = 'lastwatched' | 'added' | 'newepisode' | 'name' | 'namedesc' | 'timeswatched' | 'progress';
export type FilterKey = 'all' | 'newvideos' | 'inprogress' | 'unwatched' | 'watched';

export const SORT_KEYS: SortKey[] = ['lastwatched', 'added', 'newepisode', 'name', 'namedesc', 'timeswatched', 'progress'];
export const FILTER_KEYS: FilterKey[] = ['all', 'newvideos', 'inprogress', 'unwatched', 'watched'];

const SORT_STORAGE = 'betterstremio.librarySort';
const FILTER_STORAGE = 'betterstremio.libraryFilter';
const RENDER_STEP = 100;

const readSaved = <T extends string>(key: string, allowed: T[], fallback: T): T => {
    try {
        const saved = window.localStorage.getItem(key);
        return allowed.includes(saved as T) ? saved as T : fallback;
    } catch {
        return fallback;
    }
};

const save = (key: string, value: string) => {
    try {
        setSyncedItem(key, value);
    } catch {
        // Not saved: resets next time.
    }
};

// Lower case, accents removed, punctuation as spaces: "Re:ZERO" matches "re zero".
const normalize = (text: string) => text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const time = (value: string | null | undefined) => (value ? Date.parse(value) : NaN) || 0;

type Item = LibraryItemLibrary;
type Notifications = { items?: Record<string, unknown[]> };

const newVideosOf = (item: Item, notifications: Notifications) => notifications.items?.[item._id]?.length ?? 0;
const hasWatched = (item: Item) => (item.state?.timesWatched ?? 0) > 0 || (item.state?.flaggedWatched ?? 0) > 0;
const inProgress = (item: Item) => typeof item.progress === 'number' && item.progress > 0 && item.progress < 1;

const byName = (a: Item, b: Item) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });

const COMPARATORS: Record<SortKey, (a: Item, b: Item) => number> = {
    lastwatched: (a, b) => time(b.state?.lastWatched) - time(a.state?.lastWatched),
    added: (a, b) => time(b._ctime) - time(a._ctime),
    newepisode: (a, b) => time(b.state?.lastVidReleased) - time(a.state?.lastVidReleased),
    name: byName,
    namedesc: (a, b) => byName(b, a),
    timeswatched: (a, b) => (b.state?.timesWatched ?? 0) - (a.state?.timesWatched ?? 0),
    progress: (a, b) => (b.progress || 0) - (a.progress || 0),
};

const FILTERS: Record<FilterKey, (item: Item, notifications: Notifications) => boolean> = {
    all: () => true,
    newvideos: (item, notifications) => newVideosOf(item, notifications) > 0,
    inprogress: (item) => inProgress(item),
    unwatched: (item) => !hasWatched(item) && !inProgress(item),
    watched: (item) => hasWatched(item),
};

const useLibraryView = (library: Library, loadNextPage: () => void, notifications: Notifications) => {
    const [query, setQuery] = useState('');
    const [sort, setSortState] = useState<SortKey>(() => readSaved(SORT_STORAGE, SORT_KEYS, 'lastwatched'));
    const [filter, setFilterState] = useState<FilterKey>(() => readSaved(FILTER_STORAGE, FILTER_KEYS, 'all'));
    const [rendered, setRendered] = useState(RENDER_STEP);

    const setSort = (value: SortKey) => {
        setSortState(value);
        save(SORT_STORAGE, value);
    };
    const setFilter = (value: FilterKey) => {
        setFilterState(value);
        save(FILTER_STORAGE, value);
    };

    // Load every page of the core's list; sorting and search need all of it.
    // The core says only whether there is a next page (true/false). If a
    // request gets lost, ask again until it says there's no more.
    const hasMore = library.selected !== null && Boolean(library.selectable?.nextPage);
    useEffect(() => {
        if (!hasMore) return;
        loadNextPage();
        const retry = setInterval(() => {
            loadNextPage();
        }, 1000);
        return () => clearInterval(retry);
    }, [library.catalog.length, hasMore]);

    // Back to the top of the list whenever what's shown changes.
    useEffect(() => {
        setRendered(RENDER_STEP);
    }, [query, sort, filter, library.selected]);

    const all = useMemo(() => {
        const words = normalize(query).split(' ').filter(Boolean);
        const matches = library.catalog.filter((item) => {
            if (!FILTERS[filter](item, notifications)) return false;
            if (words.length === 0) return true;
            const name = normalize(item.name ?? '');
            return words.every((word) => name.includes(word));
        });
        // Stable sort: ties keep the core's last-watched order.
        return matches.slice().sort(COMPARATORS[sort]);
    }, [library.catalog, query, sort, filter, notifications]);

    const items = useMemo(() => all.slice(0, rendered), [all, rendered]);
    const showMore = () => setRendered((count) => (count < all.length ? count + RENDER_STEP : count));

    return {
        query,
        setQuery,
        sort,
        setSort,
        filter,
        setFilter,
        items,
        shown: all.length,
        total: library.catalog.length,
        loadingAll: hasMore,
        showMore,
    };
};

export default useLibraryView;
