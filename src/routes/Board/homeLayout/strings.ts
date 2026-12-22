// Copyright (C) 2017-2026 Smart code 203358507

// English-only for now; these strings are not in stremio-translations.
const STRINGS = {
    customize: 'Customize home screen',
    editTitle: 'Customize home screen',
    editHint: 'Drag rows to reorder them. Saved on this device; if your account has Organize content, add-on row order, names and hidden rows sync to it.',
    done: 'Done',
    reset: 'Reset',
    spotlight: 'Spotlight',
    addToCalendar: 'Show this row\'s titles in Calendar',
    removeFromCalendar: 'Stop showing this row\'s titles in Calendar',
    spotlightHint: 'Spotlight is the large rotating banner at the top of Home. Pick the catalogs it shows in Settings > Interface.',
    spotlightChoose: 'Choose Spotlight catalogs',
    spotlightSource: 'Spotlight shows',
    spotlightSourceOptions: {
        'catalogs': 'Catalogs',
        'continue-watching': 'Continue watching',
    },
    spotlightEmpty: 'Spotlight has nothing to show: choose catalogs',
    show: 'Show row',
    hide: 'Hide row',
    hidden: 'Hidden',
    moveUp: 'Move up',
    moveDown: 'Move down',
    drag: 'Drag to reorder',
    rename: 'Row name',
    view: 'Layout',
    size: 'Card size',
    shape: 'Card shape',
    lines: 'Lines',
    details: 'Details',
    previous: 'Previous',
    next: 'Next',
    viewOptions: {
        row: 'Row',
        grid: 'Grid',
        featured: 'Featured',
    },
    sizeOptions: {
        small: 'Small',
        medium: 'Medium',
        large: 'Large',
    },
    shapeOptions: {
        auto: 'Automatic',
        poster: 'Poster',
        landscape: 'Wide',
        square: 'Square',
    },
    linesOption: (lines: number) => `${lines} ${lines === 1 ? 'line' : 'lines'}`,
};

export default STRINGS;
