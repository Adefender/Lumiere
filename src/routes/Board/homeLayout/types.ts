// Copyright (C) 2017-2026 Smart code 203358507

export type RowView = 'row' | 'grid' | 'featured';
export type RowSize = 'small' | 'medium' | 'large';
export type RowShape = 'auto' | 'poster' | 'landscape' | 'square';

export type RowLayout = {
    view: RowView,
    size: RowSize,
    shape: RowShape,
    lines: number,
};

export type BuiltinRowId = 'continue-watching' | 'downloads' | 'live-tv';

export type RowConfig = {
    hidden?: boolean,
    title?: string | null,
};

// Everything the home screen keeps on this device. When the account has the core's
// content settings, catalog order, visibility and titles live there (synced) instead,
// and `catalogs` is only used for rows the core can't keep them for (see useHomeRows).
// What Spotlight shows: Stremio's add-on catalogs, or your Continue Watching.
export type SpotlightSource = 'catalogs' | 'continue-watching';

export type HomeLayoutState = {
    version: 1,
    // Row keys in the order last saved.
    order: string[],
    builtins: Partial<Record<BuiltinRowId, RowConfig>>,
    catalogs: Record<string, RowConfig>,
    layouts: Record<string, Partial<RowLayout>>,
    spotlightSource: SpotlightSource,
    // Keys of catalog rows whose titles also appear in Calendar.
    calendarRows: string[],
};

export const DEFAULT_LAYOUT: RowLayout = {
    view: 'row',
    size: 'medium',
    shape: 'auto',
    lines: 2,
};

export const BUILTIN_ROW_IDS: BuiltinRowId[] = ['continue-watching', 'downloads', 'live-tv'];

export const builtinRowKey = (id: BuiltinRowId) => `builtin:${id}`;

export const DEFAULT_STATE: HomeLayoutState = {
    version: 1,
    order: BUILTIN_ROW_IDS.map(builtinRowKey),
    builtins: {},
    catalogs: {},
    layouts: {},
    spotlightSource: 'catalogs',
    calendarRows: [],
};
