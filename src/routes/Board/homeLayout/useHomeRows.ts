// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useMemo } from 'react';
import { useModelState } from 'stremio/common';
import useContentSettings from 'stremio/common/useContentSettings';
import { resetState, setState, useHomeLayoutState } from './homeLayoutStore';
import {
    BUILTIN_ROW_IDS,
    DEFAULT_LAYOUT,
    builtinRowKey,
    type BuiltinRowId,
    type RowLayout,
    type SpotlightSource,
} from './types';

type CatalogRow = {
    kind: 'catalog',
    key: string,
    // Key of the core content setting (synced to the account). When null, order,
    // visibility and title of the row are kept on this device instead.
    contentKey: string | null,
    catalog: CatalogWithExtra | null,
    catalogIndex: number | null,
    hidden: boolean,
    customTitle: string | null,
    defaultTitle: string,
    layout: RowLayout,
};

type BuiltinRow = {
    kind: 'builtin',
    key: string,
    id: BuiltinRowId,
    hidden: boolean,
    customTitle: string | null,
    layout: RowLayout,
};

export type HomeRow = CatalogRow | BuiltinRow;

type Props = {
    catalogs: CatalogWithExtra[],
    availableBuiltins: Record<BuiltinRowId, boolean>,
    builtinTitles: Record<BuiltinRowId, string>,
    catalogLabel: (addon: { manifest: { id: string, name: string } }, catalog: { id: string, name?: string, type: string }) => string,
};

// useModelState merges updates as plain objects, so the list must be wrapped in one.
const mapCtx = (ctx: Ctx) => ({ contentSettings: ctx.contentSettings ?? [] });

const catalogFallbackKey = (catalog: CatalogWithExtra) => `catalog:${catalog.addon.manifest.id}:${catalog.type}:${catalog.id}`;

// Board catalogs only name their add-on; its address is part of their link.
const transportUrlOf = (catalog: CatalogWithExtra): string | null => {
    const url = catalog.deepLinks.discover?.match(/\/discover\/([^/]+)\//)?.[1];
    try {
        return url ? decodeURIComponent(url) : null;
    } catch {
        return null;
    }
};

// The core joins the parts of a content setting's key with "|" and splits it there again, so it can't find (or
// restore) the settings of catalogs with "|" in their address, as Torrentio's have. Lumière keeps the title,
// visibility and place of those rows in the home layout. The TV app does the same.
const coreLosesKey = (key: string) => key.split('|').length > 4;

const sameCatalog = (setting: ContentSetting, catalog: CatalogWithExtra, transportUrl: string | null) => (
    (transportUrl === null || setting.addon.transportUrl === transportUrl) &&
    setting.addon.manifest.id === catalog.addon.manifest.id &&
    setting.catalog.id === catalog.id &&
    setting.catalog.type === catalog.type
);

// Places built-in rows among catalog rows, using the order saved on this device.
// A built-in row goes before the first catalog that followed it when the order was saved.
const placeBuiltins = (catalogKeys: string[], builtinKeys: string[], savedOrder: string[]) => {
    const result = [...catalogKeys];
    const catalogKeySet = new Set(catalogKeys);
    const savedBuiltins = savedOrder.filter((key) => builtinKeys.includes(key));
    const unsaved = builtinKeys.filter((key) => !savedOrder.includes(key));
    const top: string[] = [];
    savedBuiltins.forEach((key) => {
        const position = savedOrder.indexOf(key);
        const anchor = savedOrder.slice(position + 1).find((other) => catalogKeySet.has(other));
        if (anchor !== undefined) {
            result.splice(result.indexOf(anchor), 0, key);
        } else if (savedOrder.slice(0, position).some((other) => catalogKeySet.has(other))) {
            result.push(key);
        } else {
            top.push(key);
        }
    });
    return [...top, ...unsaved, ...result];
};

// Orders rows fully by the order saved on this device. Rows that were not saved yet
// (a newly installed add-on, say) stay right after the row they follow by default.
const applySavedOrder = (defaultOrder: string[], savedOrder: string[]) => {
    const saved = new Map(savedOrder.map((key, index) => [key, index]));
    const result = defaultOrder.filter((key) => saved.has(key)).sort((a, b) => saved.get(a)! - saved.get(b)!);
    defaultOrder.forEach((key, index) => {
        if (saved.has(key)) return;
        const predecessor = defaultOrder.slice(0, index).reverse().find((other) => result.includes(other));
        result.splice(predecessor === undefined ? 0 : result.indexOf(predecessor) + 1, 0, key);
    });
    return result;
};

const useHomeRows = ({ catalogs, availableBuiltins, builtinTitles, catalogLabel }: Props) => {
    const { contentSettings } = useModelState({ model: 'ctx', action: null, map: mapCtx }) as { contentSettings: ContentSettings };
    const { updatePosition, updateVisibility, updateTitle } = useContentSettings({ contentSettings, variant: 'ctx' });
    const layoutState = useHomeLayoutState();

    const boardSettings = useMemo(() => (
        contentSettings
            .filter((setting) => setting.group === 'Board')
            .sort((a, b) => a.position - b.position)
    ), [contentSettings]);

    const layoutFor = useCallback((key: string): RowLayout => ({
        ...DEFAULT_LAYOUT,
        ...layoutState.layouts[key],
    }), [layoutState.layouts]);

    const rows = useMemo(() => {
        // Catalog rows start in the core's order (which already applies synced
        // positions), with hidden synced catalogs slotted in by their position.
        const lostKeys = new Set<string>();
        const visible: CatalogRow[] = catalogs.map((catalog, catalogIndex) => {
            const transportUrl = transportUrlOf(catalog);
            const coreKey = `Board|${transportUrl}|${catalog.type}|${catalog.id}`;
            const lost = boardSettings.length > 0 && coreLosesKey(coreKey);
            const setting = boardSettings.find((setting) => sameCatalog(setting, catalog, transportUrl)) ?? null;
            const key = lost ? coreKey : setting?.key ?? catalogFallbackKey(catalog);
            const synced = setting !== null && !lost;
            const local = synced ? undefined : layoutState.catalogs[key];
            if (lost) lostKeys.add(key);
            return {
                kind: 'catalog',
                key,
                contentKey: synced ? setting.key : null,
                catalog,
                catalogIndex,
                hidden: local?.hidden === true,
                customTitle: synced ? setting.title : local?.title ?? null,
                defaultTitle: catalogLabel(catalog.addon, catalog),
                layout: layoutFor(key),
            };
        });
        const catalogRows = [...visible];
        boardSettings
            .filter((setting) => setting.hidden)
            .forEach((setting) => {
                const row: CatalogRow = {
                    kind: 'catalog',
                    key: setting.key,
                    contentKey: setting.key,
                    catalog: null,
                    catalogIndex: null,
                    hidden: true,
                    customTitle: setting.title,
                    defaultTitle: catalogLabel(setting.addon, setting.catalog),
                    layout: layoutFor(setting.key),
                };
                const insertBefore = catalogRows.findIndex((other) => {
                    const otherSetting = boardSettings.find(({ key }) => key === other.contentKey);
                    return otherSetting !== undefined && otherSetting.position > setting.position;
                });
                catalogRows.splice(insertBefore < 0 ? catalogRows.length : insertBefore, 0, row);
            });

        const builtinRows: BuiltinRow[] = BUILTIN_ROW_IDS
            .filter((id) => availableBuiltins[id] || layoutState.builtins[id]?.hidden)
            .map((id) => {
                const key = builtinRowKey(id);
                return {
                    kind: 'builtin',
                    key,
                    id,
                    hidden: layoutState.builtins[id]?.hidden === true,
                    customTitle: layoutState.builtins[id]?.title ?? null,
                    layout: layoutFor(key),
                };
            });

        // Rows the core can't move are placed like built-in ones, once they were moved.
        const placed = catalogRows.map(({ key }) => key).filter((key) => lostKeys.has(key) && layoutState.order.includes(key));
        const defaultOrder = placeBuiltins(
            catalogRows.map(({ key }) => key).filter((key) => !placed.includes(key)),
            [...builtinRows.map(({ key }) => key), ...placed],
            layoutState.order,
        );
        // Without synced content settings, the saved order decides for catalogs too.
        const localOrder = catalogRows.some((row) => row.contentKey === null && !lostKeys.has(row.key));
        const order = localOrder ? applySavedOrder(defaultOrder, layoutState.order) : defaultOrder;
        const byKey = new Map<string, HomeRow>();
        catalogRows.forEach((row) => byKey.set(row.key, row));
        builtinRows.forEach((row) => byKey.set(row.key, row));
        return order.map((key) => byKey.get(key)).filter((row): row is HomeRow => row !== undefined);
    }, [catalogs, boardSettings, availableBuiltins, layoutState, layoutFor, catalogLabel]);

    const titleOf = useCallback((row: HomeRow) => {
        if (row.customTitle) return row.customTitle;
        return row.kind === 'builtin' ? builtinTitles[row.id] : row.defaultTitle;
    }, [builtinTitles]);

    const moveRow = useCallback((key: string, toIndex: number) => {
        const fromIndex = rows.findIndex((row) => row.key === key);
        if (fromIndex < 0 || toIndex < 0 || toIndex >= rows.length || fromIndex === toIndex) return;
        const next = [...rows];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        setState((state) => ({ ...state, order: next.map((row) => row.key) }));

        if (moved.kind === 'catalog' && moved.contentKey !== null) {
            // Positions in the core count every board catalog, including ones not shown here.
            const isSynced = (row: HomeRow): row is CatalogRow => row.kind === 'catalog' && row.contentKey !== null;
            const allKeys = boardSettings.map((setting) => setting.key).filter((other) => other !== moved.contentKey);
            const after = next.slice(toIndex + 1).find(isSynced);
            const before = next.slice(0, toIndex).reverse().find(isSynced);
            const position = after ? allKeys.indexOf(after.contentKey!) : before ? allKeys.indexOf(before.contentKey!) + 1 : 0;
            if (position >= 0) updatePosition(moved.contentKey, position);
        }
    }, [rows, boardSettings, updatePosition]);

    const setHidden = useCallback((row: HomeRow, hidden: boolean) => {
        if (row.kind === 'builtin') {
            setState((state) => ({
                ...state,
                builtins: { ...state.builtins, [row.id]: { ...state.builtins[row.id], hidden } },
            }));
        } else if (row.contentKey !== null) {
            updateVisibility(row.contentKey, !hidden);
        } else {
            setState((state) => ({
                ...state,
                catalogs: { ...state.catalogs, [row.key]: { ...state.catalogs[row.key], hidden } },
            }));
        }
    }, [updateVisibility]);

    const setTitle = useCallback((row: HomeRow, title: string | null) => {
        const value = title !== null && title.trim().length > 0 ? title.trim() : null;
        if (row.kind === 'builtin') {
            setState((state) => ({
                ...state,
                builtins: { ...state.builtins, [row.id]: { ...state.builtins[row.id], title: value } },
            }));
        } else if (row.contentKey !== null) {
            updateTitle(row.contentKey, value);
        } else {
            setState((state) => ({
                ...state,
                catalogs: { ...state.catalogs, [row.key]: { ...state.catalogs[row.key], title: value } },
            }));
        }
    }, [updateTitle]);

    const setLayout = useCallback((key: string, layout: Partial<RowLayout>) => {
        setState((state) => ({
            ...state,
            layouts: { ...state.layouts, [key]: { ...state.layouts[key], ...layout } },
        }));
    }, []);

    const setSpotlightSource = useCallback((spotlightSource: SpotlightSource) => {
        setState((state) => ({ ...state, spotlightSource }));
    }, []);

    const setInCalendar = useCallback((key: string, inCalendar: boolean) => {
        setState((state) => ({
            ...state,
            calendarRows: inCalendar ?
                Array.from(new Set([...state.calendarRows, key]))
                :
                state.calendarRows.filter((rowKey) => rowKey !== key),
        }));
    }, []);

    // Resets what is kept on this device. Synced catalog order, titles and visibility stay.
    const resetLayout = useCallback(() => resetState(), []);

    return {
        rows,
        titleOf,
        moveRow,
        setHidden,
        setTitle,
        setLayout,
        resetLayout,
        spotlightSource: layoutState.spotlightSource,
        setSpotlightSource,
        calendarRows: layoutState.calendarRows,
        setInCalendar,
    };
};

export default useHomeRows;
