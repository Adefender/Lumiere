// Copyright (C) 2017-2026 Smart code 203358507

// Stremio's core keeps the whole library in localStorage, split into two buckets:
// 'library' and 'library_recent' (recently changed items). The core only exposes
// parts of it to the UI, so this reads it directly. Read-only: never write here.

export type StoredLibraryItem = {
    _id: string,
    name: string,
    type: string,
    poster?: string | null,
    removed: boolean,
    temp: boolean,
    _mtime: string,
    state?: {
        timesWatched?: number,
        flaggedWatched?: number,
        timeOffset?: number,
        video_id?: string | null,
        lastWatched?: string | null,
        noNotif?: boolean,
    },
};

const BUCKET_KEYS = ['library', 'library_recent'];

const readBucket = (key: string): Record<string, StoredLibraryItem> => {
    try {
        const raw = window.localStorage.getItem(key);
        const bucket = raw !== null ? JSON.parse(raw) : null;
        return bucket && typeof bucket.items === 'object' && bucket.items !== null ? bucket.items : {};
    } catch {
        return {};
    }
};

const mtimeOf = (item: StoredLibraryItem) => Date.parse(item._mtime) || 0;

// All library items, the newest copy of each.
export const readLibraryItems = (): StoredLibraryItem[] => {
    const items = new Map<string, StoredLibraryItem>();
    BUCKET_KEYS.forEach((key) => {
        Object.values(readBucket(key)).forEach((item) => {
            if (item && typeof item._id === 'string') {
                const current = items.get(item._id);
                if (!current || mtimeOf(item) >= mtimeOf(current)) {
                    items.set(item._id, item);
                }
            }
        });
    });
    return Array.from(items.values()).sort((a, b) => mtimeOf(b) - mtimeOf(a));
};

export const isInLibrary = (item: StoredLibraryItem | undefined) => item !== undefined && !item.removed;

// Watched without being added: the core keeps these as "temp" items.
export const hasWatchedEpisodes = (item: StoredLibraryItem) =>
    (item.state?.timesWatched ?? 0) > 0 || (item.state?.flaggedWatched ?? 0) > 0;
