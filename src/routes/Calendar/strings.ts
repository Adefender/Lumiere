// Copyright (C) 2017-2026 Smart code 203358507

// English labels for BetterStremio's Calendar views. Not in Stremio's translations yet.
const STRINGS = {
    title: 'Calendar',
    tabs: { month: 'Month', week: 'Week', countdowns: 'Countdowns' },
    viewLabel: 'Calendar view',
    today: 'Today',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    previousWeek: 'Previous week',
    nextWeek: 'Next week',
    loading: 'Loading episodes…',
    failed: 'Some shows could not be loaded. Try again later.',
    nothingAiring: 'Nothing airing',
    aired: 'Aired',
    episodes: (count: number) => (count === 1 ? '1 episode' : `${count} episodes`),
    inLibrary: 'In your library',
    fromRows: 'From Home rows',
    watch: 'Watch',
    details: 'Details',
    outToday: 'Out today',
    upNextToday: 'Later today',
    thisWeek: 'This week',
    countdowns: {
        title: 'Your shows',
        hint: 'Sorted by the next episode.',
        airing: 'Airing now',
        soon: 'Coming soon',
        ended: 'Season ended',
        empty: 'No shows here.',
        outNow: 'Out now',
        lastAired: 'Last episode',
        nextEpisode: 'Next episode',
        aired: (count: number) => (count === 1 ? '1 episode aired' : `${count} episodes aired`),
        premiere: 'Premiere',
        newSeason: 'New season',
    },
};

export default STRINGS;
