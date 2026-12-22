// Copyright (C) 2017-2026 Smart code 203358507

import { createThemeManager, Platform } from '@stremio/themes';

const themes = createThemeManager(Platform.DESKTOP);
type ThemeOption = ReturnType<typeof themes.list>[number] & { seasonal?: boolean };
export const listThemes: (selectedId?: string, date?: Date) => ThemeOption[] = themes.list;
// Seasonal themes keep our own logo and icon instead of their Stremio ones.
const symbol: string = require('/assets/images/stremio_symbol.png');

export const getActiveSeasonalTheme = (date: Date) =>
    listThemes(themes.default, date).find(({ seasonal }) => seasonal);

export const resolveThemeId = (selectedId: string | null, hasPremium: boolean, date: Date) => {
    if (selectedId && (hasPremium || selectedId === themes.default)) return selectedId;
    return getActiveSeasonalTheme(date)?.manifest.id ?? themes.default;
};

export const applyTheme = (id?: string, date?: Date) => {
    const theme = listThemes(id, date).find(({ manifest }) => manifest.id === id);
    const activeId = theme?.manifest.id ?? themes.default;
    const root = document.documentElement;

    themes.set(activeId);
    root.dataset.colorScheme = theme?.manifest.scheme ?? 'dark';
    root.toggleAttribute('data-seasonal', !!theme?.seasonal);

    const artwork = (name: string): string => require(`theme-assets/${activeId}/${name}.svg`);
    if (theme?.seasonal) {
        root.style.setProperty('--stremio-symbol', `url("${symbol}")`);
        root.style.setProperty('--theme-lights', `url("${artwork('lights')}")`);
        root.style.setProperty('--theme-texture', `url("${artwork('texture')}")`);
        root.style.setProperty('--theme-scene', `url("${artwork('scene')}")`);
    } else {
        root.style.removeProperty('--stremio-symbol');
        root.style.removeProperty('--theme-lights');
        root.style.removeProperty('--theme-texture');
        root.style.removeProperty('--theme-scene');
    }
};

export default themes;
