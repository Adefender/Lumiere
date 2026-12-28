// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useMemo, useRef, useState } from 'react';
import { loadSkipTimes, partAt, type SkipPart } from 'stremio/common/skipTimes';
import useSkipSettings from 'stremio/common/useSkipSettings';

// How long the button shows by itself, in playing time. Later it comes with the controls.
const PROMPT_TIME = 15000;
// With less than this after the ending, the next episode is what follows.
const AFTER_ENDING_TIME = 45000;

const NO_PARTS: SkipPart[] = [];
const keyOf = (part: SkipPart | null) => part === null ? null : `${part.kind}:${part.from}`;

type Options = {
    videoId: string | null,
    stream: unknown,
    time: number | null,
    duration: number | null,
    videos: { season?: number, episode?: number }[],
    // Stremio's own times, which it has for some accounts.
    introOutro: IntroOutro | null,
    streamingServerUrl: string | null,
    hasNextVideo: boolean,
    // The next video popup takes the place of the button at the ending.
    nextVideoPopup: boolean,
    onSkip: (part: SkipPart) => void,
};

const useSkipParts = ({ videoId, stream, time, duration, videos, introOutro, streamingServerUrl, hasNextVideo, nextVideoPopup, onSkip }: Options) => {
    const [{ order, automatic }] = useSkipSettings();
    const [found, setFound] = useState<{ request: string, parts: SkipPart[] } | null>(null);
    const videosRef = useRef(videos);
    videosRef.current = videos;

    // Some streams correct their length a little while they load.
    const length = duration !== null && Number.isFinite(duration) && duration > 0 ? Math.round(duration / 5000) * 5000 : null;
    const request = videoId !== null && length !== null && order !== 'OFF' && stream !== null ? JSON.stringify([videoId, length, order, streamingServerUrl, videos.length > 0]) : null;
    useEffect(() => {
        if (request === null || videoId === null || duration === null) return;
        let current = true;
        const episodes = videosRef.current.flatMap(({ season, episode }) => typeof season === 'number' && typeof episode === 'number' ? [{ season, episode }] : []);
        loadSkipTimes({ videoId, duration, order, episodes, streamingServerUrl }).then((parts) => {
            if (current) setFound({ request, parts });
        });
        return () => { current = false; };
    }, [request]);

    const own = found !== null && found.request === request ? found.parts : NO_PARTS;
    const parts = useMemo(() => {
        if (order === 'OFF') return NO_PARTS;
        if (own.length > 0 || introOutro === null || length === null) return own;
        const { intro, outro } = introOutro;
        return [
            ...(intro && Number.isFinite(intro.from) && Number.isFinite(intro.to) ? [{ kind: 'intro' as const, from: intro.from, to: intro.to }] : []),
            ...(Number.isFinite(outro) && outro > 0 && length - outro >= 5000 ? [{ kind: 'ending' as const, from: outro, to: length }] : []),
        ];
    }, [own, introOutro, order, length]);

    const leadsOn = (part: SkipPart) => hasNextVideo && length !== null && length - part.to < AFTER_ENDING_TIME;
    const ending = parts.find(({ kind }) => kind === 'ending') ?? null;
    const intro = parts.find(({ kind }) => kind === 'intro') ?? null;
    const endingLeadsOn = ending !== null && leadsOn(ending);

    const at = time !== null ? partAt(parts, time) : null;
    // Without a next episode there's nothing after the ending to skip to.
    const part = at !== null && at.kind === 'ending' && (endingLeadsOn ? nextVideoPopup : length === null || length - at.to <= 5000) ? null : at;
    const key = keyOf(part);

    const [entered, setEntered] = useState<{ key: string, time: number } | null>(null);
    const [dismissed, setDismissed] = useState<string | null>(null);
    const skippedAlone = useRef(new Set<string>());

    useEffect(() => {
        setDismissed(null);
        skippedAlone.current.clear();
    }, [stream]);

    useEffect(() => {
        setEntered(key !== null && time !== null ? { key, time } : null);
        // By itself only once, so that going back to watch it works.
        if (automatic && part !== null && key !== null && part.kind !== 'ending' && !skippedAlone.current.has(key)) {
            skippedAlone.current.add(key);
            onSkip(part);
        }
    }, [key]);

    const prompt = part !== null && entered !== null && entered.key === key && time !== null && time >= entered.time && time < entered.time + PROMPT_TIME;

    // For the marks on the seek bar.
    const marks = useMemo(() => intro === null && ending === null ? null : {
        intro: intro !== null ? { from: intro.from, to: intro.to, duration: null } : null,
        outro: ending !== null ? ending.from : null,
    }, [intro, ending]);

    return {
        part: part !== null && dismissed !== key ? part : null,
        prompt,
        playsNext: part !== null && part.kind === 'ending' && endingLeadsOn,
        // Where the next video popup opens.
        nextVideoFrom: endingLeadsOn ? ending.from : null,
        marks,
        dismiss: () => setDismissed(key),
    };
};

export default useSkipParts;
