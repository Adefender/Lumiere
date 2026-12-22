// Copyright (C) 2017-2026 Smart code 203358507

import { useSyncExternalStore } from 'react';
import { DEFAULT_STATE, type HomeLayoutState } from './types';
import { SETTINGS_SYNCED_EVENT, setSyncedItem } from 'stremio/common/settingsSync';

// Storage for the home screen layout, synced through the account by settingsSync.

const STORAGE_KEY = 'betterstremio.homeLayout';

const listeners = new Set<() => void>();

const read = (): HomeLayoutState => {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null) return DEFAULT_STATE;
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || parsed.version !== 1) return DEFAULT_STATE;
        return {
            ...DEFAULT_STATE,
            ...parsed,
            order: Array.isArray(parsed.order) ? parsed.order.filter((key: unknown) => typeof key === 'string') : DEFAULT_STATE.order,
            builtins: parsed.builtins && typeof parsed.builtins === 'object' ? parsed.builtins : {},
            catalogs: parsed.catalogs && typeof parsed.catalogs === 'object' ? parsed.catalogs : {},
            layouts: parsed.layouts && typeof parsed.layouts === 'object' ? parsed.layouts : {},
            spotlightSource: parsed.spotlightSource === 'continue-watching' ? 'continue-watching' : 'catalogs',
            calendarRows: Array.isArray(parsed.calendarRows) ? parsed.calendarRows.filter((key: unknown) => typeof key === 'string') : [],
        };
    } catch {
        return DEFAULT_STATE;
    }
};

let state: HomeLayoutState = read();

const getState = () => state;

const setState = (update: (state: HomeLayoutState) => HomeLayoutState) => {
    state = update(state);
    try {
        setSyncedItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        console.error('HomeLayout', 'Failed to save', error);
    }
    listeners.forEach((listener) => listener());
};

// Settings arrived from another device.
window.addEventListener(SETTINGS_SYNCED_EVENT, () => {
    state = read();
    listeners.forEach((listener) => listener());
});

const resetState = () => setState(() => DEFAULT_STATE);

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

const useHomeLayoutState = () => useSyncExternalStore(subscribe, getState);

export { getState, setState, resetState, subscribe, useHomeLayoutState };
