// Copyright (C) 2017-2026 Smart code 203358507

// When an episode's recap, opening and ending are, from people who submit them to IntroDB (all shows) and
// AniSkip (anime). The TV app has the same rules in core/SkipTimes.kt and core/AnimeMap.kt.

import { SETTINGS_SYNCED_EVENT, setSyncedItem } from './settingsSync';

export type SkipKind = 'recap' | 'intro' | 'ending';
export type SkipPart = { kind: SkipKind, from: number, to: number };
type SkipSource = 'introdb' | 'aniskip';
type SkipAnswer = { parts: SkipPart[], without: SkipKind[] };
type Episode = { season: number, episode: number };
type EpisodeId = { source: string, id: string, season: number | null, episode: number };
type MapRow = { imdb: string, season: string, offset: number, mal: string, kitsu: string };

export type SkipOrder = 'INTRODB_FIRST' | 'ANISKIP_FIRST' | 'INTRODB_ONLY' | 'ANISKIP_ONLY' | 'OFF';
export type SkipSettings = { order: SkipOrder, automatic: boolean };

export const SKIP_ORDERS: Record<SkipOrder, { label: string, sources: SkipSource[] }> = {
    INTRODB_FIRST: { label: 'IntroDB, then AniSkip', sources: ['introdb', 'aniskip'] },
    ANISKIP_FIRST: { label: 'AniSkip, then IntroDB', sources: ['aniskip', 'introdb'] },
    INTRODB_ONLY: { label: 'Only IntroDB', sources: ['introdb'] },
    ANISKIP_ONLY: { label: 'Only AniSkip (anime)', sources: ['aniskip'] },
    OFF: { label: 'Off', sources: [] },
};

const STORAGE_KEY = 'betterstremio.skip';
const CHANGED_EVENT = 'betterstremio:skip-changed';
const REQUEST_TIMEOUT = 12000;
// With less left there's nothing to skip any more.
const MINIMUM_LEFT = 3000;
// Episodes that Cinemeta doesn't list, which would shift all later ones: a One Piece crossover.
const LEFT_OUT: Record<string, number[]> = { tt0388629: [590] };

export const parseSkipSettings = (value: string | null): SkipSettings => {
    try {
        const parsed = JSON.parse(value ?? 'null');
        const order = Object.prototype.hasOwnProperty.call(SKIP_ORDERS, parsed?.order) ? parsed.order : 'INTRODB_FIRST';
        return { order, automatic: parsed?.automatic === true };
    } catch {
        return { order: 'INTRODB_FIRST', automatic: false };
    }
};

// A string, so that it can be compared as a store's snapshot.
export const readSkipSettings = () => window.localStorage.getItem(STORAGE_KEY);

export const saveSkipSettings = (settings: SkipSettings) => {
    setSyncedItem(STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event(CHANGED_EVENT));
};

export const subscribeSkipSettings = (onChange: () => void) => {
    window.addEventListener(CHANGED_EVENT, onChange);
    window.addEventListener(SETTINGS_SYNCED_EVENT, onChange);
    return () => {
        window.removeEventListener(CHANGED_EVENT, onChange);
        window.removeEventListener(SETTINGS_SYNCED_EVENT, onChange);
    };
};

// `tt123:2:5`, or `kitsu:123:5` and `mal:123:5` without seasons.
export const parseEpisodeId = (videoId: unknown): EpisodeId | null => {
    const parts = typeof videoId === 'string' ? videoId.split(':') : [];
    if (parts.length !== 3 || !/^\d+$/.test(parts[2]) || Number(parts[2]) === 0) return null;
    const episode = Number(parts[2]);
    if (parts[0].startsWith('tt') && /^\d+$/.test(parts[1])) return { source: 'imdb', id: parts[0], season: Number(parts[1]), episode };
    if (parts[0] === 'kitsu' || parts[0] === 'mal') return { source: parts[0], id: parts[1], season: null, episode };
    return null;
};

export const parseAnimeMap = (text: string): MapRow[] => text.split('\n').flatMap((line) => {
    const [imdb, season, offset, mal, kitsu] = line.split('\t');
    return kitsu === undefined ? [] : [{ imdb, season, offset: Number(offset) || 0, mal, kitsu: kitsu.trim() }];
});

const numberAcrossSeasons = (id: EpisodeId, episodes: Episode[]) => {
    if ((id.season ?? 0) < 1) return null;
    const numbers = Array.from(new Set(episodes.filter(({ season }) => season > 0).map(({ season, episode }) => season * 100000 + episode))).sort((a, b) => a - b);
    const index = numbers.indexOf((id.season as number) * 100000 + id.episode);
    return index === -1 ? null : (LEFT_OUT[id.id] ?? []).reduce((number, missing) => number >= missing ? number + 1 : number, index + 1);
};

export const toMal = (rows: MapRow[], id: EpisodeId, episodes: Episode[]): { mal: string, episode: number } | null => {
    if (id.source === 'mal') return { mal: id.id, episode: id.episode };
    if (id.source === 'kitsu') {
        const row = rows.find(({ kitsu }) => kitsu === id.id);
        return row ? { mal: row.mal, episode: id.episode } : null;
    }
    const pick = (season: string, number: number) => {
        const row = rows
            .filter((row) => row.imdb === id.id && row.season === season && row.offset < number)
            .reduce((best: MapRow | null, row) => best === null || row.offset > best.offset ? row : best, null);
        return row ? { mal: row.mal, episode: number - row.offset } : null;
    };
    const bySeason = pick(String(id.season), id.episode);
    if (bySeason !== null) return bySeason;
    const number = numberAcrossSeasons(id, episodes);
    return number === null ? null : pick('a', number);
};

export const toImdb = (rows: MapRow[], id: EpisodeId): { imdb: string, season: number, episode: number } | null => {
    if (id.source === 'imdb') return { imdb: id.id, season: id.season as number, episode: id.episode };
    const row = rows.find((row) => row.imdb !== '' && (id.source === 'mal' ? row.mal : row.kitsu) === id.id);
    return row && /^\d+$/.test(row.season) ? { imdb: row.imdb, season: Number(row.season), episode: row.offset + id.episode } : null;
};

export const readIntroDb = (json: any, duration: number): SkipAnswer => {
    const names: [string, SkipKind][] = [['recap', 'recap'], ['intro', 'intro'], ['outro', 'ending']];
    return {
        parts: names.flatMap(([name, kind]) => json?.[name] ? [{ kind, from: json[name].start_ms ?? 0, to: json[name].end_ms ?? duration }] : []),
        without: names.filter(([name]) => json?.[`no_${name}`] === true).map(([, kind]) => kind),
    };
};

export const readAniSkip = (json: any): SkipAnswer => {
    const kinds: Record<string, SkipKind> = { 'op': 'intro', 'mixed-op': 'intro', 'ed': 'ending', 'mixed-ed': 'ending', 'recap': 'recap' };
    const parts: SkipPart[] = [];
    (Array.isArray(json?.results) ? json.results : []).forEach(({ skipType, interval }: any) => {
        const kind = kinds[skipType];
        if (kind && !parts.some((part) => part.kind === kind)) {
            parts.push({ kind, from: Math.round(interval.startTime * 1000), to: Math.round(interval.endTime * 1000) });
        }
    });
    return { parts, without: [] };
};

// Whether it can be right for this video; times from a longer cut can't.
const plausible = ({ kind, from, to }: SkipPart, duration: number) => {
    const length = to - from;
    return from >= 0 && length >= 4000 && length <= 600000 && to <= duration + 5000 &&
        (kind === 'ending' ? from > duration / 2 : from < duration * 0.6);
};

// Asks the next source only for an opening or ending that the ones before don't know.
export const combine = async (sources: SkipSource[], duration: number, ask: (source: SkipSource) => Promise<SkipAnswer>): Promise<SkipPart[]> => {
    const parts: SkipPart[] = [];
    const settled = new Set<SkipKind>();
    for (const source of sources) {
        if (settled.has('intro') && settled.has('ending')) break;
        const answer = await ask(source);
        const usable = answer.parts.filter((part) => !settled.has(part.kind) && plausible(part, duration));
        usable.forEach((part) => parts.push({ ...part, to: Math.min(part.to, duration) }));
        [...usable.map(({ kind }) => kind), ...answer.without].forEach((kind) => settled.add(kind));
    }
    return parts.sort((a, b) => a.from - b.from);
};

export const partAt = (parts: SkipPart[], time: number): SkipPart | null => parts
    .filter(({ from, to }) => time >= from && time < to - MINIMUM_LEFT)
    .reduce((latest: SkipPart | null, part) => latest === null || part.from > latest.from ? part : latest, null);

const getJson = async (url: string) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
    if (!response.ok) throw new Error(`${response.status}`);
    return response.json();
};

let animeMap: Promise<MapRow[]> | null = null;
const loadAnimeMap = () => {
    animeMap ??= fetch('anime-map.tsv')
        .then((response) => response.ok ? response.text() : Promise.reject(new Error(`${response.status}`)))
        .then(parseAnimeMap)
        .catch((error) => {
            // The next episode tries again.
            animeMap = null;
            throw error;
        });
    return animeMap;
};

type Request = {
    videoId: string,
    duration: number,
    order: SkipOrder,
    episodes: Episode[],
    streamingServerUrl: string | null,
};

export const loadSkipTimes = async ({ videoId, duration, order, episodes, streamingServerUrl }: Request): Promise<SkipPart[]> => {
    const id = parseEpisodeId(videoId);
    if (id === null) return [];
    return combine(SKIP_ORDERS[order].sources, duration, async (source) => {
        try {
            if (source === 'introdb') {
                const episode = toImdb(id.source === 'imdb' ? [] : await loadAnimeMap(), id);
                // It doesn't answer web pages, so the streaming server on this device asks.
                if (episode === null || streamingServerUrl === null) return { parts: [], without: [] };
                const proxy = new URL(`/proxy/d=${encodeURIComponent('https://api.introdb.app')}/segments`, streamingServerUrl);
                return readIntroDb(await getJson(`${proxy.href}?imdb_id=${episode.imdb}&season=${episode.season}&episode=${episode.episode}`), duration);
            }
            const episode = toMal(id.source === 'mal' ? [] : await loadAnimeMap(), id, episodes);
            if (episode === null) return { parts: [], without: [] };
            const types = ['op', 'mixed-op', 'ed', 'mixed-ed', 'recap'].map((type) => `types=${type}`).join('&');
            // It leaves out times made for a video of another length.
            return readAniSkip(await getJson(`https://api.aniskip.com/v2/skip-times/${episode.mal}/${episode.episode}?${types}&episodeLength=${duration / 1000}`));
        } catch (error) {
            // It answers 404 when it doesn't know the episode.
            console.warn('SkipTimes', source, error);
            return { parts: [], without: [] };
        }
    });
};
