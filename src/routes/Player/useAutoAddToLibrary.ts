// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useRef } from 'react';
import { useCore } from 'stremio/core';
import { isInLibrary, readLibraryItems } from 'stremio/common/libraryStorage';

// The point at which Stremio itself counts an episode as watched.
const WATCHED_THRESHOLD = 0.7;

// Adds a show to the Library once an episode has been watched, so it appears
// in Calendar and gets new-episode notifications. Movies are left alone.
const useAutoAddToLibrary = (metaItem: any | null, time: number | null, duration: number | null) => {
    const core = useCore();
    const handled = useRef<string | null>(null);

    const watched = metaItem !== null && metaItem.type === 'series' &&
        typeof time === 'number' && typeof duration === 'number' && duration > 0 &&
        time >= duration * WATCHED_THRESHOLD;

    useEffect(() => {
        if (!watched || handled.current === metaItem.id) return;
        handled.current = metaItem.id;

        const stored = readLibraryItems().find((item) => item._id === metaItem.id);
        if (isInLibrary(stored)) return;

        core.transport.dispatch({
            action: 'Ctx',
            args: { action: 'AddToLibrary', args: metaItem },
        });
    }, [watched, metaItem, core]);
};

export default useAutoAddToLibrary;
