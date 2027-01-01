// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo, useState } from 'react';
import classNames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import { MalEpisodeBadge } from 'stremio/components/MalProgressBadge';
import { type Episode, episodeLabel } from '../useAllShowsCalendar';
import STRINGS from '../strings';
import Poster from './Poster';
import styles from './Views.less';

type Props = {
    episodes: Episode[],
};

type Group = 'airing' | 'soon' | 'ended';

type ShowCountdown = {
    showId: string,
    show: string,
    poster: string | null,
    source: Episode['source'],
    detailsHref: string,
    next: Episode | null,
    last: Episode | null,
    aired: number,
    group: Group | null,
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
// A season counts as just ended for this long after its last episode.
const ENDED_WINDOW = 60 * DAY;
// The newest episode counts as "out now" for this long.
const FRESH_WINDOW = 2 * DAY;

const countdownText = (target: Date, now: Date) => {
    const diff = target.getTime() - now.getTime();
    if (diff < HOUR) return `${Math.max(1, Math.round(diff / 60000))} min`;
    if (diff < DAY) return `${Math.round(diff / HOUR)} h`;
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const days = Math.round((startOfTarget - startOfToday) / DAY);
    return days === 1 ? '1 day' : `${days} days`;
};

const whenText = (date: Date) => date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) +
    ' · ' + date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

const CountdownView = ({ episodes }: Props) => {
    const [tab, setTab] = useState<Group>('airing');
    const now = new Date();

    const shows = useMemo(() => {
        const byShow = new Map<string, Episode[]>();
        episodes.forEach((episode) => {
            const list = byShow.get(episode.showId);
            if (list) list.push(episode);
            else byShow.set(episode.showId, [episode]);
        });
        return Array.from(byShow.values()).map((list): ShowCountdown => {
            const next = list.find((episode) => episode.released > now) ?? null;
            const released = list.filter((episode) => episode.released <= now);
            const last = released[released.length - 1] ?? null;
            const season = next?.season ?? last?.season ?? null;
            const aired = released.filter((episode) => episode.season === season).length;
            let group: Group | null = null;
            if (next !== null) {
                const premiere = last === null || next.episode === 1 || (last.season !== null && next.season !== last.season);
                group = premiere ? 'soon' : 'airing';
            } else if (last !== null && now.getTime() - last.released.getTime() < ENDED_WINDOW) {
                group = 'ended';
            }
            const first = list[0];
            return { showId: first.showId, show: first.show, poster: first.poster, source: first.source, detailsHref: first.detailsHref, next, last, aired, group };
        });
    }, [episodes]);

    const counts = { airing: 0, soon: 0, ended: 0 };
    shows.forEach((show) => {
        if (show.group) counts[show.group] += 1;
    });

    const visible = shows
        .filter((show) => show.group === tab)
        .sort((a, b) => (tab === 'ended' ?
            (b.last?.released.getTime() ?? 0) - (a.last?.released.getTime() ?? 0)
            :
            (a.next?.released.getTime() ?? 0) - (b.next?.released.getTime() ?? 0)));

    const tabs: [Group, string][] = [['airing', STRINGS.countdowns.airing], ['soon', STRINGS.countdowns.soon], ['ended', STRINGS.countdowns.ended]];

    return (
        <div className={styles['countdown-view']}>
            <div className={styles['view-header']}>
                <h2 className={styles['view-title']}>{STRINGS.countdowns.title}</h2>
                <div className={styles['view-hint']}>{STRINGS.countdowns.hint}</div>
                <div className={styles['segmented']} role={'tablist'}>
                    {tabs.map(([id, label]) => (
                        <Button
                            key={id}
                            className={classNames(styles['segment'], { [styles['active']]: tab === id })}
                            role={'tab'}
                            aria-selected={tab === id}
                            onClick={() => setTab(id)}
                        >
                            {`${label} · ${counts[id]}`}
                        </Button>
                    ))}
                </div>
            </div>
            {
                visible.length === 0 ?
                    <div className={styles['empty']}>{STRINGS.countdowns.empty}</div>
                    :
                    <div className={styles['countdown-grid']}>
                        {visible.map((show) => {
                            const fresh = show.last !== null && now.getTime() - show.last.released.getTime() < FRESH_WINDOW;
                            const focus = tab === 'ended' ? show.last : show.next;
                            const premiereLabel = show.next && (show.last === null || show.next.episode === 1) ? STRINGS.countdowns.premiere : STRINGS.countdowns.newSeason;
                            return (
                                <article key={show.showId} className={styles['countdown-card']}>
                                    <Button className={styles['countdown-poster-link']} href={show.detailsHref} title={show.show}>
                                        <Poster className={styles['countdown-poster']} src={show.poster} title={show.show} source={show.source.kind}>
                                            {focus ? <MalEpisodeBadge className={styles['poster-badge']} episode={focus} /> : null}
                                        </Poster>
                                    </Button>
                                    <div className={styles['countdown-info']}>
                                        <h3 className={styles['countdown-show']}>{show.show}</h3>
                                        <div className={styles['countdown-meta']}>
                                            {focus ? `${tab === 'soon' ? `${premiereLabel} · ` : ''}${episodeLabel(focus)}${focus.title && focus.season !== null ? ` — ${focus.title}` : ''}` : ''}
                                        </div>
                                        {
                                            tab === 'ended' ?
                                                <div className={styles['countdown-when']}>
                                                    {show.last ? `${STRINGS.countdowns.lastAired} · ${whenText(show.last.released)}` : ''}
                                                </div>
                                                :
                                                <div className={styles['countdown-row']}>
                                                    <div className={styles['countdown-number']}>{show.next ? countdownText(show.next.released, now) : ''}</div>
                                                    <div className={styles['countdown-when']}>{show.next ? whenText(show.next.released) : ''}</div>
                                                </div>
                                        }
                                        <div className={styles['countdown-footer']}>
                                            <div className={styles['countdown-meta']}>{`${STRINGS.countdowns.aired(show.aired)} · ${show.source.label}`}</div>
                                            {
                                                fresh && show.last ?
                                                    <Button className={styles['accent-button-small']} href={show.last.streamsHref}>
                                                        <Icon className={styles['icon']} name={'play'} />
                                                        <div className={styles['label']}>{`${STRINGS.countdowns.outNow} · ${episodeLabel(show.last)}`}</div>
                                                    </Button>
                                                    :
                                                    null
                                            }
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
            }
        </div>
    );
};

export default CountdownView;
