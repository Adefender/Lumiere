// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import { MalEpisodeBadge } from 'stremio/components/MalProgressBadge';
import { type Episode, dayKey, episodeLabel, groupByDay } from '../useAllShowsCalendar';
import STRINGS from '../strings';
import Poster from './Poster';
import styles from './Views.less';

type Props = {
    year: number,
    month: number,
    episodes: Episode[],
    onPrevious: () => void,
    onNext: () => void,
    onToday: () => void,
};

const POSTERS_PER_DAY = 3;

const MonthView = ({ year, month, episodes, onPrevious, onNext, onToday }: Props) => {
    const todayKey = dayKey(new Date());
    const days = useMemo(() => groupByDay(episodes), [episodes]);
    const monthStart = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    // Monday-first grid.
    const leading = (monthStart.getDay() + 6) % 7;
    const inThisMonth = todayKey.startsWith(`${year}-${String(month).padStart(2, '0')}`);
    const [selected, setSelected] = useState<number>(inThisMonth ? new Date().getDate() : 1);

    useEffect(() => {
        setSelected(inThisMonth ? new Date().getDate() : 1);
    }, [year, month]);

    const monthName = monthStart.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const weekdays = useMemo(() => Array.from({ length: 7 }, (_, index) => (
        new Date(2024, 0, 1 + index).toLocaleDateString(undefined, { weekday: 'short' })
    )), []);

    const cells = Array.from({ length: daysInMonth }, (_, index) => {
        const date = new Date(year, month - 1, index + 1);
        const key = dayKey(date);
        return { day: index + 1, date, key, episodes: days.get(key) ?? [], today: key === todayKey, past: key < todayKey };
    });

    const selectedDate = new Date(year, month - 1, selected);
    const selectedEpisodes = days.get(dayKey(selectedDate)) ?? [];

    return (
        <div className={styles['month-view']}>
            <div className={styles['month-main']}>
                <div className={styles['view-header']}>
                    <h2 className={styles['view-title']}>{monthName}</h2>
                    <Button className={styles['round-button']} title={STRINGS.previousMonth} aria-label={STRINGS.previousMonth} onClick={onPrevious}>
                        <Icon className={styles['icon']} name={'chevron-back'} />
                    </Button>
                    <Button className={styles['round-button']} title={STRINGS.nextMonth} aria-label={STRINGS.nextMonth} onClick={onNext}>
                        <Icon className={styles['icon']} name={'chevron-forward'} />
                    </Button>
                    <Button className={styles['pill-button']} onClick={onToday}>{STRINGS.today}</Button>
                </div>
                <div className={styles['month-grid']}>
                    {weekdays.map((weekday) => (
                        <div key={weekday} className={styles['weekday']}>{weekday}</div>
                    ))}
                    {Array.from({ length: leading }, (_, index) => (
                        <div key={`empty-${index}`} />
                    ))}
                    {cells.map((cell) => (
                        <Button
                            key={cell.key}
                            className={classNames(styles['day-cell'], {
                                [styles['selected']]: cell.day === selected,
                                [styles['past']]: cell.past,
                            })}
                            aria-label={`${cell.date.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, ${STRINGS.episodes(cell.episodes.length)}`}
                            aria-pressed={cell.day === selected}
                            onClick={() => setSelected(cell.day)}
                        >
                            <div className={styles['day-top']}>
                                <div className={classNames(styles['day-number'], { [styles['today']]: cell.today })}>{cell.day}</div>
                                {
                                    cell.episodes.length > POSTERS_PER_DAY ?
                                        <div className={styles['day-more']}>{`+${cell.episodes.length - POSTERS_PER_DAY}`}</div>
                                        :
                                        null
                                }
                            </div>
                            <div className={styles['day-posters']}>
                                {cell.episodes.slice(0, POSTERS_PER_DAY).map((episode) => (
                                    <Poster key={episode.key} className={styles['day-poster']} src={episode.poster} title={episode.show} source={episode.source.kind} />
                                ))}
                            </div>
                        </Button>
                    ))}
                </div>
                <div className={styles['legend']}>
                    <div className={styles['legend-item']}><div className={classNames(styles['legend-swatch'], styles['source-library'])} />{STRINGS.inLibrary}</div>
                    <div className={styles['legend-item']}><div className={classNames(styles['legend-swatch'], styles['source-row'])} />{STRINGS.fromRows}</div>
                </div>
            </div>
            <aside className={styles['day-panel']}>
                <h3 className={styles['day-panel-title']}>
                    {selectedDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                <div className={styles['day-panel-count']}>
                    {selectedEpisodes.length === 0 ? STRINGS.nothingAiring : STRINGS.episodes(selectedEpisodes.length)}
                </div>
                {selectedEpisodes.map((episode) => (
                    <Button key={episode.key} className={styles['panel-episode']} href={episode.streamsHref} title={episode.show}>
                        <Poster className={styles['panel-poster']} src={episode.poster} title={episode.show} source={episode.source.kind} />
                        <div className={styles['panel-info']}>
                            <div className={styles['panel-show']}>{episode.show}</div>
                            <div className={styles['panel-episode-row']}>
                                <div className={styles['panel-meta']}>{episodeLabel(episode)}</div>
                                <MalEpisodeBadge episode={episode} />
                            </div>
                            <div className={styles['panel-meta']}>
                                {`${episode.released.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} · ${episode.source.label}`}
                            </div>
                        </div>
                    </Button>
                ))}
            </aside>
        </div>
    );
};

export default MonthView;
