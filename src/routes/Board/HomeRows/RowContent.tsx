// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo } from 'react';
import { type RowLayout, type RowShape } from '../homeLayout/types';
import { hdBackgroundOf, logoOf } from '../homeLayout/artwork';
import FeaturedRow from './FeaturedRow';
import GridRow from './GridRow';

const MetaRow = require('stremio/components/MetaRow');
const { MetaItem } = require('stremio/components');
const useTranslate = require('stremio/common/useTranslate');

const SIZE_DENSITY: Record<RowLayout['size'], number> = {
    small: 1.35,
    medium: 1,
    large: 0.72,
};

// Wide cards are drawn much bigger than the poster-width wide cards Stremio uses by default.
const FORCED_LANDSCAPE_DENSITY = 0.55;

export const rowDensity = (layout: RowLayout) => (
    SIZE_DENSITY[layout.size] * (layout.shape === 'landscape' ? FORCED_LANDSCAPE_DENSITY : 1)
);

export const effectiveShape = (layout: RowLayout, items: any[] | null | undefined): Exclude<RowShape, 'auto'> => {
    if (layout.shape !== 'auto') return layout.shape;
    const shape = Array.isArray(items) ? items[0]?.posterShape : null;
    return shape === 'landscape' || shape === 'square' ? shape : 'poster';
};

const backgroundOf = (item: any): string | null => hdBackgroundOf(item) ?? item?.background ?? null;

// Turns a library item into what the featured hero shows.
// Catalog items: sharper backdrop and a logo when the add-on has none.
const catalogHero = (item: any) => ({
    ...item,
    background: backgroundOf(item),
    logo: logoOf(item),
});

const libraryHero = (item: any) => ({
    ...item,
    background: backgroundOf(item) ?? item.poster,
    logo: logoOf(item),
    description: item.description ?? null,
    releaseInfo: item.releaseInfo ?? null,
    runtime: item.runtime ?? null,
    released: item.released ?? null,
});

const withShape = (items: any[], shape: RowShape) => {
    if (shape === 'auto') return items;
    return items.map((item) => ({
        ...item,
        posterShape: shape,
        poster: shape === 'landscape' ? (backgroundOf(item) ?? item.poster) : item.poster,
    }));
};

type CatalogProps = {
    title?: string,
    catalog: CatalogWithExtra,
    catalogIndex: number,
    layout: RowLayout,
    loadNextPage: (index: number) => void,
};

export const CatalogRowContent = React.memo(({ title, catalog, catalogIndex, layout, loadNextPage }: CatalogProps) => {
    const t = useTranslate();
    const content = catalog.content;

    const shapedCatalog = useMemo(() => {
        if (content?.type !== 'Ready') return catalog;
        return { ...catalog, content: { ...content, content: withShape(content.content, layout.shape) } };
    }, [catalog, content, layout.shape]);

    switch (content?.type) {
        case 'Ready': {
            if (layout.view === 'featured') {
                return (
                    <FeaturedRow
                        className={'animation-fade-in'}
                        title={title}
                        catalog={catalog}
                        itemComponent={MetaItem}
                        heroFor={catalogHero}
                        catalogIndex={catalogIndex}
                        onLoadNextPage={loadNextPage}
                        hasMore={Boolean(catalog.nextPage)}
                        loadingMore={Boolean(catalog.loadingNextPage)}
                    />
                );
            }
            if (layout.view === 'grid') {
                return (
                    <GridRow
                        className={'animation-fade-in'}
                        title={title}
                        catalog={shapedCatalog}
                        itemComponent={MetaItem}
                        layout={layout}
                        landscape={effectiveShape(layout, content.content) === 'landscape'}
                    />
                );
            }
            return (
                <MetaRow
                    className={'animation-fade-in'}
                    title={title}
                    catalog={shapedCatalog}
                    itemComponent={MetaItem}
                    scrollable={true}
                    catalogIndex={catalogIndex}
                    onLoadNextPage={loadNextPage}
                    hasMore={Boolean(catalog.nextPage)}
                    loadingMore={Boolean(catalog.loadingNextPage)}
                />
            );
        }
        case 'Err': {
            if (content.content === 'EmptyContent') return null;
            return (
                <MetaRow
                    className={'animation-fade-in'}
                    title={title}
                    catalog={catalog}
                    message={content.content}
                />
            );
        }
        default: {
            return (
                <MetaRow.Placeholder
                    className={'animation-fade-in'}
                    catalog={catalog}
                    title={title ?? t.catalogTitle(catalog)}
                />
            );
        }
    }
});

CatalogRowContent.displayName = 'CatalogRowContent';

type BuiltinProps = {
    title: string,
    catalog: any,
    itemComponent: React.ElementType,
    notifications?: any,
    layout: RowLayout,
    landscape: boolean,
};

export const BuiltinRowContent = React.memo(({ title, catalog, itemComponent, notifications, layout, landscape }: BuiltinProps) => {
    const shapedCatalog = useMemo(() => (
        layout.shape === 'auto' ? catalog : { ...catalog, items: withShape(catalog.items, layout.shape) }
    ), [catalog, layout.shape]);

    if (layout.view === 'featured') {
        return (
            <FeaturedRow
                className={'animation-fade-in'}
                title={title}
                catalog={catalog}
                itemComponent={itemComponent}
                notifications={notifications}
                heroFor={libraryHero}
            />
        );
    }
    if (layout.view === 'grid') {
        return (
            <GridRow
                className={'animation-fade-in'}
                title={title}
                catalog={shapedCatalog}
                itemComponent={itemComponent}
                notifications={notifications}
                layout={layout}
                landscape={landscape || effectiveShape(layout, catalog.items) === 'landscape'}
            />
        );
    }
    return (
        <MetaRow
            className={'animation-fade-in'}
            title={title}
            catalog={shapedCatalog}
            itemComponent={itemComponent}
            scrollable={true}
            notifications={notifications}
        />
    );
});

BuiltinRowContent.displayName = 'BuiltinRowContent';
