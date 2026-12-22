// Copyright (C) 2017-2024 Smart code 203358507

import React, { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toPath } from 'stremio-router';
import classNames from 'classnames';
import { useProfile, withCoreSuspender } from 'stremio/common';
import { Button, MainNavBars } from 'stremio/components';
import Placeholder from './Placeholder';
import useCalendar from './useCalendar';
import { useShows } from './useAllShowsCalendar';
import MonthView from './Views/MonthView';
import WeekView from './Views/WeekView';
import CountdownView from './Views/CountdownView';
import STRINGS from './strings';
import { setSyncedItem } from 'stremio/common/settingsSync';
import styles from './Calendar.less';

type Tab = 'month' | 'week' | 'countdowns';

const TAB_KEY = 'betterstremio.calendarTab';
const TABS: Tab[] = ['month', 'week', 'countdowns'];

const readTab = (): Tab => {
    try {
        const saved = window.localStorage.getItem(TAB_KEY);
        return TABS.includes(saved as Tab) ? saved as Tab : 'month';
    } catch {
        return 'month';
    }
};

const Calendar = () => {
    const { year, month } = useParams();
    const urlParams = React.useMemo(() => ({
        year,
        month
    }), [year, month]);
    const calendar = useCalendar(urlParams);
    const profile = useProfile();
    const navigate = useNavigate();

    const [tab, setTab] = useState<Tab>(readTab);
    const selectTab = useCallback((next: Tab) => {
        setTab(next);
        try {
            setSyncedItem(TAB_KEY, next);
        } catch {
            // Not saved: the tab resets next time.
        }
    }, []);

    // Episodes of every show in the Library and chosen Home rows, not just the
    // 100 shows the core asks about.
    const shows = useShows(profile.auth !== null);

    const now = new Date();
    const selectedYear = calendar.selected?.year ?? now.getFullYear();
    const selectedMonth = calendar.selected?.month ?? now.getMonth() + 1;
    const onPreviousMonth = useCallback(() => navigate(toPath(calendar.selectable.prev.deepLinks.calendar)), [calendar.selectable]);
    const onNextMonth = useCallback(() => navigate(toPath(calendar.selectable.next.deepLinks.calendar)), [calendar.selectable]);
    const onThisMonth = useCallback(() => navigate('/calendar'), []);

    return (
        <MainNavBars className={styles['calendar']} route={'calendar'}>
            {
                profile.auth !== null ?
                    <div className={classNames(styles['page'], 'animation-fade-in')}>
                        <div className={styles['page-header']}>
                            <h1 className={styles['page-title']}>{STRINGS.title}</h1>
                            <div className={styles['tabs']} role={'tablist'} aria-label={STRINGS.viewLabel}>
                                {TABS.map((id) => (
                                    <Button
                                        key={id}
                                        className={classNames(styles['tab'], { [styles['active']]: tab === id })}
                                        role={'tab'}
                                        aria-selected={tab === id}
                                        onClick={() => selectTab(id)}
                                    >
                                        {STRINGS.tabs[id]}
                                    </Button>
                                ))}
                            </div>
                        </div>
                        {
                            shows.loading ?
                                <div className={styles['status']}>{STRINGS.loading}</div>
                                :
                                shows.failed > 0 ?
                                    <div className={styles['status']}>{STRINGS.failed}</div>
                                    :
                                    null
                        }
                        {
                            tab === 'month' ?
                                <MonthView
                                    year={selectedYear}
                                    month={selectedMonth}
                                    episodes={shows.episodes}
                                    onPrevious={onPreviousMonth}
                                    onNext={onNextMonth}
                                    onToday={onThisMonth}
                                />
                                :
                                tab === 'week' ?
                                    <WeekView episodes={shows.episodes} />
                                    :
                                    <CountdownView episodes={shows.episodes} />
                        }
                    </div>
                    :
                    <Placeholder />
            }
        </MainNavBars>
    );
};

const CalendarFallback = () => (
    <MainNavBars className={styles['calendar']} route={'calendar'} />
);

export default withCoreSuspender(Calendar, CalendarFallback);
