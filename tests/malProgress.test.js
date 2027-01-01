// Copyright (C) 2017-2026 Smart code 203358507

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

// Jest has no TypeScript setup here, so the module is compiled by hand.
const load = (file) => {
    const source = fs.readFileSync(path.join(__dirname, file), 'utf8');
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    const exported = {};
    new Function('require', 'exports', outputText)(require, exported);
    return exported;
};

const { idFromHref, progressOfEpisode, progressOfTitle } = load('../src/common/malProgress.ts');

const entry = (malId, title, season, rest = {}) => ({
    malId, title, season, imdbId: 'tt1', offset: 0, watched: 1, total: 12, status: 'completed', updatedAt: '2026-01-01T00:00:00+00:00', ...rest,
});

const first = entry(1, 'Blue Box', 1, { total: 25, updatedAt: '2026-12-01T00:00:00+00:00' });
const second = entry(2, 'Blue Box Season 2', 2, { status: 'watching' });
const spinOff = entry(3, 'Blue Box Mini', null, { updatedAt: '2026-12-20T00:00:00+00:00' });
const list = [first, second, spinOff, entry(4, 'Other', 1, { imdbId: 'tt2' }), entry(5, 'Film', null, { imdbId: 'tt3', total: 1 })];

describe('MAL progress on posters', () => {
    test('shows the season being watched', () => {
        expect(progressOfTitle(list, 'tt1', 'Blue Box', 'https://images.metahub.space/poster/tt1')).toBe(second);
    });

    test('shows the season that the title names', () => {
        const both = [{ ...first, status: 'watching' }, second];
        expect(progressOfTitle(both, 'tt1', 'Blue Box: Season 2')).toBe(second);
        expect(progressOfTitle(list, 'tt1', 'Blue Box', 'https://cdn.myanimelist.net/images/anime/1.jpg')).toBe(first);
    });

    test('shows the newest season when none is being watched, before spin-offs', () => {
        expect(progressOfTitle([{ ...second, status: 'completed' }, first, spinOff], 'tt1')).toBe(first);
    });

    test('shows nothing for films and titles not on the list', () => {
        expect(progressOfTitle(list, 'tt3')).toBeNull();
        expect(progressOfTitle(list, 'tt9')).toBeNull();
        expect(progressOfTitle(list, 'kitsu:1')).toBeNull();
    });

    test('finds titles without an IMDb ID', () => {
        expect(progressOfTitle([entry(7, 'New', 1, { imdbId: null })], 'mal:7').malId).toBe(7);
    });
});

describe('MAL progress of an episode', () => {
    test('uses the season of the episode', () => {
        expect(progressOfEpisode(list, 'tt1', 1, 3)).toBe(first);
        expect(progressOfEpisode(list, 'tt1', 2, 3)).toBe(second);
        expect(progressOfEpisode(list, 'tt1', 3, 1)).toBeNull();
        expect(progressOfEpisode(list, 'tt1', 0, 1)).toBeNull();
    });

    test('tells the parts of a season apart', () => {
        const partTwo = entry(2, 'Part 2', 1, { offset: 12 });
        const parts = [entry(1, 'Part 1', 1), partTwo];
        expect(progressOfEpisode(parts, 'tt1', 1, 12).malId).toBe(1);
        expect(progressOfEpisode(parts, 'tt1', 1, 13)).toBe(partTwo);
        // Part 2 isn't on the list.
        expect(progressOfEpisode([parts[0]], 'tt1', 1, 13)).toBeNull();
    });

    test('shows nothing when two entries claim the episode', () => {
        expect(progressOfEpisode([first, { ...first, malId: 9 }], 'tt1', 1, 1)).toBeNull();
    });

    test('one entry can cover every season', () => {
        expect(progressOfEpisode([entry(21, 'One Piece', 'all', { total: null })], 'tt1', 22, 5).malId).toBe(21);
    });
});

test('reads the title ID from a details link', () => {
    expect(idFromHref('#/detail/series/tt1/tt1%3A1%3A2')).toBe('tt1');
    expect(idFromHref('#/detail/anime/mal%3A7')).toBe('mal:7');
    expect(idFromHref(null)).toBeNull();
});
