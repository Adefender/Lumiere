// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useMemo, useState } from 'react';
import { imdbIdOf } from './artwork';

// Spotlight is normally filled by Stremio's core from add-on catalogs. This builds
// the same kind of items from Continue Watching instead. Library items have no
// description or genres, so those come from Cinemeta, Stremio's own metadata add-on.
const CINEMETA = 'https://v3-cinemeta.strem.io';
const MAX_ITEMS = 10;

const metaCache = new Map<string, Promise<any | null>>();

const fetchMeta = (type: string, id: string): Promise<any | null> => {
    const key = `${type}/${id}`;
    let request = metaCache.get(key);
    if (!request) {
        request = fetch(`${CINEMETA}/meta/${key}.json`)
            .then((response) => (response.ok ? response.json() : null))
            .then((body) => body?.meta ?? null)
            .catch(() => {
                metaCache.delete(key);
                return null;
            });
        metaCache.set(key, request);
    }
    return request;
};

const toSpotlightItem = (item: any, meta: any | null) => ({
    id: item._id,
    type: item.type,
    name: item.name,
    poster: item.poster,
    posterShape: item.posterShape,
    background: meta?.background ?? null,
    logo: meta?.logo ?? null,
    description: meta?.description ?? null,
    releaseInfo: meta?.releaseInfo ?? null,
    released: meta?.released ?? null,
    runtime: meta?.runtime ?? null,
    links: Array.isArray(meta?.links) ? meta.links : [],
    // Cinemeta trailers carry no player links, so Spotlight shows no trailer button here.
    trailerStreams: [],
    inLibrary: true,
    deepLinks: {
        // Watch resumes where you left off.
        player: item.deepLinks?.player ?? null,
        metaDetailsStreams: item.deepLinks?.metaDetailsStreams ?? null,
        metaDetailsVideos: item.deepLinks?.metaDetailsVideos ?? null,
    },
});

const useContinueWatchingSpotlight = (items: any[], enabled: boolean) => {
    const [metas, setMetas] = useState<Record<string, any>>({});
    const picked = useMemo(() => (enabled ? items.slice(0, MAX_ITEMS) : []), [items, enabled]);

    useEffect(() => {
        let cancelled = false;
        picked.forEach((item) => {
            const id = imdbIdOf(item);
            if (id === null || (item.type !== 'movie' && item.type !== 'series')) return;
            fetchMeta(item.type, id).then((meta) => {
                if (!cancelled && meta !== null) {
                    setMetas((current) => (current[item._id] ? current : { ...current, [item._id]: meta }));
                }
            });
        });
        return () => {
            cancelled = true;
        };
    }, [picked]);

    return useMemo(() => picked.map((item) => toSpotlightItem(item, metas[item._id] ?? null)), [picked, metas]);
};

export default useContinueWatchingSpotlight;
