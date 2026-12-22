// Copyright (C) 2017-2026 Smart code 203358507

// Stremio's image service has full-resolution backdrops and logos for any title
// with an IMDb ID. Add-ons often only provide small or blurry ones.
const METAHUB = 'https://images.metahub.space';

const IMDB_ID = /^tt\d+$/;
const IMDB_URL = /imdb\.com\/title\/(tt\d+)/;

export const imdbIdOf = (item: any): string | null => {
    for (const id of [item?._id, item?.id, item?.imdb_id]) {
        if (typeof id === 'string' && IMDB_ID.test(id)) return id;
    }
    for (const link of item?.links ?? []) {
        const match = typeof link?.url === 'string' ? IMDB_URL.exec(link.url) : null;
        if (match) return match[1];
    }
    return null;
};

const nonEmpty = (value: unknown): string | null => (typeof value === 'string' && value.length > 0 ? value : null);

// Full-size backdrop when the title has an IMDb ID, otherwise the add-on's own.
export const hdBackgroundOf = (item: any): string | null => {
    const id = imdbIdOf(item);
    return id !== null ? `${METAHUB}/background/medium/${id}/img` : nonEmpty(item?.background);
};

// The add-on's logo first, then the image service's. A missing logo falls back to the title text.
export const logoOf = (item: any): string | null => {
    const logo = nonEmpty(item?.logo);
    if (logo !== null) return logo;
    const id = imdbIdOf(item);
    return id !== null ? `${METAHUB}/logo/medium/${id}/img` : null;
};
