// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import Logo from 'stremio/components/Logo';
import { MalEpisodeBadge } from 'stremio/components/MalProgressBadge';
import { type Episode, dayKey, episodeLabel, groupByDay } from '../useAllShowsCalendar';
import STRINGS from '../strings';
import Poster from './Poster';
import styles from './Views.less';

type Props = {
    episodes: Episode[],
};

const startOfWeek = (date: Date) => {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return start;
};

const timeOf = (date: Date) => date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

// Time left until an episode, like "1d 06h 30m" or "16h 05m".
const countdownOf = (target: Date, now: Date) => {
    const minutes = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 60000));
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const rest = minutes % 60;
    const pad = (value: number) => String(value).padStart(2, '0');
    return days > 0 ? `${days}d ${pad(hours)}h ${pad(rest)}m` : hours > 0 ? `${hours}h ${pad(rest)}m` : `${rest}m`;
};

// Episodes of one day, grouped under the time they come out.
const bySlot = (list: Episode[]) => {
    const slots: { time: number, episodes: Episode[] }[] = [];
    list.forEach((episode) => {
        const time = episode.released.getTime();
        const slot = slots[slots.length - 1];
        if (slot && slot.time === time) slot.episodes.push(episode);
        else slots.push({ time, episodes: [episode] });
    });
    return slots;
};

const TICK = 30 * 1000;

const WeekView = ({ episodes }: Props) => {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), TICK);
        return () => clearInterval(interval);
    }, []);
    const todayKey = dayKey(now);
    const [weekStart, setWeekStart] = useState(() => startOfWeek(now));
    const days = useMemo(() => groupByDay(episodes), [episodes]);

    const week = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index);
        const key = dayKey(date);
        return { date, key, today: key === todayKey, episodes: days.get(key) ?? [] };
    });

    // The banner: today's newest released episode, else the next one today.
    const today = days.get(todayKey) ?? [];
    const released = today.filter((episode) => episode.released <= now);
    const hero = released[released.length - 1] ?? today.find((episode) => episode.released > now) ?? null;
    const heroOut = hero !== null && hero.released <= now;

    const shiftWeek = (weeks: number) => {
        setWeekStart((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() + weeks * 7));
    };

    const end = week[6].date;
    const range = `${weekStart.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;

    return (
        <div className={styles['week-view']}>
            <div className={styles['view-header']}>
                <h2 className={styles['view-title']}>{range}</h2>
                <Button className={styles['round-button']} title={STRINGS.previousWeek} aria-label={STRINGS.previousWeek} onClick={() => shiftWeek(-1)}>
                    <Icon className={styles['icon']} name={'chevron-back'} />
                </Button>
                <Button className={styles['round-button']} title={STRINGS.nextWeek} aria-label={STRINGS.nextWeek} onClick={() => shiftWeek(1)}>
                    <Icon className={styles['icon']} name={'chevron-forward'} />
                </Button>
                <Button className={styles['pill-button']} onClick={() => setWeekStart(startOfWeek(new Date()))}>{STRINGS.today}</Button>
            </div>
            {
                hero !== null ?
                    <section className={styles['week-hero']}>
                        {/* A blurred copy fills the banner; the sharp image sits whole on the right. */}
                        {hero.background ? <img className={styles['week-hero-blur']} src={hero.background} alt={''} aria-hidden={'true'} /> : null}
                        <div className={styles['week-hero-shade']} />
                        {hero.background ? <img className={styles['week-hero-image']} src={hero.background} alt={''} /> : null}
                        <div className={styles['week-hero-content']}>
                            <div className={classNames(styles['week-hero-badge'], { [styles['later']]: !heroOut })}>
                                {heroOut ? STRINGS.outToday : `${STRINGS.upNextToday} · ${timeOf(hero.released)}`}
                            </div>
                            <h3 className={styles['week-hero-title']}>
                                <Logo className={styles['week-hero-logo']} logo={hero.logo} name={hero.show} />
                            </h3>
                            <div className={styles['week-hero-meta']}>
                                {hero.title && hero.season !== null ? `${episodeLabel(hero)} — ${hero.title}` : episodeLabel(hero)}
                            </div>
                            <MalEpisodeBadge episode={hero} />
                            <div className={styles['week-hero-actions']}>
                                {
                                    heroOut ?
                                        <Button className={styles['accent-button']} href={hero.streamsHref}>
                                            <Icon className={styles['icon']} name={'play'} />
                                            <div className={styles['label']}>{STRINGS.watch}</div>
                                        </Button>
                                        :
                                        null
                                }
                                <Button className={styles['surface-button']} href={hero.detailsHref}>{STRINGS.details}</Button>
                            </div>
                        </div>
                    </section>
                    :
                    null
            }
            <div className={styles['week-scroll']}>
                <div className={styles['timeline-grid']}>
                    {week.map((day) => (
                        <section key={day.key} className={classNames(styles['timeline-day'], { [styles['today']]: day.today })}>
                            <h3 className={styles['timeline-day-title']}>
                                <span className={styles['timeline-weekday']}>{day.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                                <span className={styles['timeline-date']}>{day.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                            </h3>
                            {
                                day.episodes.length === 0 ?
                                    <div className={styles['week-empty']}>{STRINGS.nothingAiring}</div>
                                    :
                                    <ol className={styles['timeline']}>
                                        {bySlot(day.episodes).map((slot) => {
                                            const aired = slot.time <= now.getTime();
                                            return (
                                                <li key={slot.time} className={classNames(styles['timeline-slot'], { [styles['aired']]: aired })}>
                                                    <div className={styles['timeline-time']}>
                                                        <span className={styles['timeline-clock']}>{timeOf(new Date(slot.time))}</span>
                                                        <span className={styles['timeline-countdown']}>
                                                            {aired ? STRINGS.aired : countdownOf(new Date(slot.time), now)}
                                                        </span>
                                                    </div>
                                                    {slot.episodes.map((episode) => (
                                                        <Button key={episode.key} className={styles['timeline-episode']} href={episode.streamsHref} title={episode.show}>
                                                            <Poster className={styles['timeline-poster']} src={episode.poster} title={episode.show} source={episode.source.kind}>
                                                                <MalEpisodeBadge className={styles['poster-badge']} episode={episode} />
                                                            </Poster>
                                                            <div className={styles['timeline-info']}>
                                                                <div className={styles['timeline-show']}>{episode.show}</div>
                                                                <div className={styles['timeline-meta']}>{`${episodeLabel(episode)} · ${episode.source.label}`}</div>
                                                            </div>
                                                            {aired ? <Icon className={styles['timeline-check']} name={'checkmark'} /> : null}
                                                        </Button>
                                                    ))}
                                                </li>
                                            );
                                        })}
                                    </ol>
                            }
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default WeekView;
