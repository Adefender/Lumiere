// Copyright (C) 2017-2026 Smart code 203358507

// Home rows chosen to appear in Calendar. Home saves the IMDb IDs of each chosen
// row's titles here when it loads them, and Calendar reads them. Kept on this device.
const STORAGE_KEY = 'betterstremio.calendarSources';

type CalendarSource = {
    title: string,
    ids: string[],
    updated: number,
};

type CalendarSources = Record<string, CalendarSource>;

const read = (): CalendarSources => {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
};

const write = (sources: CalendarSources) => {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sources));
    } catch {
        // Storage full or unavailable: Calendar just won't include these rows.
    }
};

// Saves a row's IDs and drops rows that are no longer chosen.
export const syncCalendarSources = (chosenKeys: string[], loaded: Record<string, { title: string, ids: string[] }>) => {
    const current = read();
    const next: CalendarSources = {};
    chosenKeys.forEach((key) => {
        const fresh = loaded[key];
        if (fresh) {
            const previous = current[key];
            const same = previous && previous.title === fresh.title && previous.ids.join(',') === fresh.ids.join(',');
            next[key] = same ? previous : { ...fresh, updated: Date.now() };
        } else if (current[key]) {
            next[key] = current[key];
        }
    });
    if (JSON.stringify(next) !== JSON.stringify(current)) {
        write(next);
    }
};

export const readCalendarSourceIds = (): string[] => {
    return Array.from(new Set(Object.values(read()).flatMap((source) => (Array.isArray(source?.ids) ? source.ids : []))));
};

// Which chosen row each title came from (the first one, if several).
export const readCalendarSourceTitles = (): Record<string, string> => {
    const titles: Record<string, string> = {};
    Object.values(read()).forEach((source) => {
        (Array.isArray(source?.ids) ? source.ids : []).forEach((id) => {
            if (!(id in titles)) titles[id] = source.title;
        });
    });
    return titles;
};
