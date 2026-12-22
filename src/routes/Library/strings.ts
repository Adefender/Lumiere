// Copyright (C) 2017-2026 Smart code 203358507

const STRINGS = {
    searchPlaceholder: 'Search your library',
    clearSearch: 'Clear search',
    sortTitle: 'Sort',
    filterTitle: 'Show',
    sorts: {
        lastwatched: 'Last watched',
        added: 'Recently added',
        newepisode: 'Newest episode',
        name: 'Name A–Z',
        namedesc: 'Name Z–A',
        timeswatched: 'Most watched',
        progress: 'Progress',
    },
    filters: {
        all: 'Everything',
        newvideos: 'New episodes',
        inprogress: 'In progress',
        unwatched: 'Not started',
        watched: 'Watched',
    },
    count: (shown: number, total: number) => shown === total ? `${total} titles` : `${shown} of ${total} titles`,
    loadingAll: 'Loading all titles…',
    noMatches: 'Nothing matches',
};

export default STRINGS;
