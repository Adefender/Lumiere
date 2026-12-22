// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useMemo, useState } from 'react';
import { hasWatchedEpisodes, readLibraryItems } from 'stremio/common/libraryStorage';
import { readCalendarSourceTitles } from 'stremio/common/calendarSources';

// Stremio's core asks Cinemeta about only the 100 most recently changed shows in
// the Library. This asks about all of them, 100 per request (Cinemeta's limit),
// plus shows you watched episodes of without adding them, plus titles from Home
// rows chosen for Calendar.
const CINEMETA = 'https://v3-cinemeta.strem.io';
const METAHUB = 'https://images.metahub.space';
const IDS_PER_REQUEST = 100;
const IMDB_ID = /^tt\d+$/;

type CinemetaVideo = {
    id: string,
    title?: string,
    name?: string,
    released?: string,
    thumbnail?: string,
    season?: number,
    episode?: number,
};

type CinemetaMeta = {
    id: string,
    type: string,
    name: string,
    poster?: string,
    background?: string,
    logo?: string,
    videos?: CinemetaVideo[],
};

// Where a show comes from: your Library (or watched), or a Home row.
export type ShowSource = {
    kind: 'library' | 'row',
    label: string,
};

export type Episode = {
    key: string,
    showId: string,
    show: string,
    poster: string | null,
    background: string | null,
    logo: string | null,
    title: string,
    season: number | null,
    episode: number | null,
    released: Date,
    source: ShowSource,
    detailsHref: string,
    streamsHref: string,
};

export type ShowsState = {
    loading: boolean,
    failed: number,
    shows: number,
    episodes: Episode[],
};

const batchCache = new Map<string, Promise<CinemetaMeta[] | null>>();

const fetchBatch = (ids: string[]): Promise<CinemetaMeta[] | null> => {
    const key = ids.join(',');
    let request = batchCache.get(key);
    if (!request) {
        request = fetch(`${CINEMETA}/catalog/series/calendar-videos/calendarVideosIds=${encodeURIComponent(key)}.json`)
            .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
            // Shows Cinemeta doesn't know come back as null.
            .then((body) => (Array.isArray(body?.metasDetailed) ? body.metasDetailed.filter((meta: CinemetaMeta | null) => meta && typeof meta.id === 'string') : []))
            .catch(() => {
                // Let the next visit retry.
                batchCache.delete(key);
                return null;
            });
        batchCache.set(key, request);
    }
    return request;
};

const LIBRARY_SOURCE: ShowSource = { kind: 'library', label: 'Library' };

// Library shows first, then titles from Home rows chosen for Calendar.
const collectShows = (): Map<string, ShowSource> => {
    const shows = new Map<string, ShowSource>();
    readLibraryItems()
        .filter((item) => item.type === 'series' && IMDB_ID.test(item._id))
        .filter((item) => !item.removed || (item.temp && hasWatchedEpisodes(item)))
        .forEach((item) => shows.set(item._id, LIBRARY_SOURCE));
    Object.entries(readCalendarSourceTitles()).forEach(([id, label]) => {
        if (IMDB_ID.test(id) && !shows.has(id)) shows.set(id, { kind: 'row', label });
    });
    return shows;
};

const toEpisodes = (metas: CinemetaMeta[], sources: Map<string, ShowSource>): Episode[] => {
    const episodes: Episode[] = [];
    metas.forEach((meta) => {
        const showHref = `#/detail/${encodeURIComponent(meta.type)}/${encodeURIComponent(meta.id)}`;
        (Array.isArray(meta?.videos) ? meta.videos : []).forEach((video) => {
            if (!video || typeof video.released !== 'string') return;
            const released = new Date(video.released);
            if (Number.isNaN(released.getTime())) return;
            episodes.push({
                key: `${meta.id}:${video.id}`,
                showId: meta.id,
                show: meta.name,
                poster: meta.poster ?? `${METAHUB}/poster/medium/${meta.id}/img`,
                background: meta.background ?? `${METAHUB}/background/medium/${meta.id}/img`,
                logo: meta.logo ?? null,
                title: video.title ?? video.name ?? '',
                season: typeof video.season === 'number' ? video.season : null,
                episode: typeof video.episode === 'number' ? video.episode : null,
                released,
                source: sources.get(meta.id) ?? LIBRARY_SOURCE,
                detailsHref: showHref,
                streamsHref: `${showHref}/${encodeURIComponent(video.id)}`,
            });
        });
    });
    return episodes.sort((a, b) => a.released.getTime() - b.released.getTime());
};

export const useShows = (active: boolean): ShowsState => {
    const [state, setState] = useState<{ loading: boolean, failed: number, metas: CinemetaMeta[], sources: Map<string, ShowSource> }>(
        { loading: true, failed: 0, metas: [], sources: new Map() }
    );

    useEffect(() => {
        if (!active) return;
        let cancelled = false;
        const sources = collectShows();
        const ids = Array.from(sources.keys());
        const batches: string[][] = [];
        for (let index = 0; index < ids.length; index += IDS_PER_REQUEST) {
            batches.push(ids.slice(index, index + IDS_PER_REQUEST));
        }
        setState((current) => ({ ...current, loading: batches.length > 0, sources }));
        Promise.all(batches.map(fetchBatch)).then((results) => {
            if (cancelled) return;
            setState({
                loading: false,
                failed: results.filter((result) => result === null).length,
                metas: results.flatMap((result) => result ?? []),
                sources,
            });
        });
        return () => {
            cancelled = true;
        };
    }, [active]);

    const episodes = useMemo(() => toEpisodes(state.metas, state.sources), [state.metas, state.sources]);

    return { loading: state.loading, failed: state.failed, shows: state.sources.size, episodes };
};

// Local calendar day, as YYYY-MM-DD, for grouping.
export const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const groupByDay = (episodes: Episode[]) => {
    const days = new Map<string, Episode[]>();
    episodes.forEach((episode) => {
        const key = dayKey(episode.released);
        const list = days.get(key);
        if (list) list.push(episode);
        else days.set(key, [episode]);
    });
    return days;
};

export const episodeLabel = (episode: Episode) => (
    episode.season !== null && episode.episode !== null ? `S${episode.season} · E${episode.episode}` : episode.title
);
