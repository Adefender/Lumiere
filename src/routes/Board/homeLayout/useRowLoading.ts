// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import getVisibleChildrenRange from 'stremio/common/getVisibleChildrenRange';
import { useRouteActive } from 'stremio/common/useRouteFocused';

const debounce: (callback: () => void, wait: number) => { (): void, cancel: () => void } = require('lodash.debounce');

type Props = {
    loadRange: (range: { start: number, end: number }) => void,
    preloadRows?: number,
    // Changes whenever the rendered rows change, so loading is re-measured.
    rowsSignature: string,
};

// Loads the catalogs of rows that are on screen (plus a few around them).
// Rows mark their core catalog index with data-catalog-index, so rows can be in
// any order. Each run of consecutive indices is requested separately; the core
// keeps catalogs that are already loaded, so the requests add up.
const useRowLoading = ({ loadRange, preloadRows = 0, rowsSignature }: Props) => {
    const active = useRouteActive();
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const measure = useCallback(() => {
        const container = scrollContainerRef.current;
        if (!active || !container) return;

        const range = getVisibleChildrenRange(container);
        if (range === null) return;

        const children = Array.from(container.children);
        const from = Math.max(0, range.start - preloadRows);
        const to = Math.min(children.length - 1, range.end + preloadRows);
        const indices = Array.from(new Set(children
            .slice(from, to + 1)
            .map((child) => (child as HTMLElement).dataset.catalogIndex)
            .filter((value): value is string => typeof value === 'string')
            .map(Number)
            .filter((value) => Number.isInteger(value))))
            .sort((a, b) => a - b);

        let start: number | null = null;
        indices.forEach((index, position) => {
            if (start === null) start = index;
            const next = indices[position + 1];
            if (next !== index + 1) {
                loadRange({ start, end: index });
                start = null;
            }
        });
    }, [active, preloadRows, loadRange]);

    const onScroll = useMemo(() => debounce(measure, 250), [measure]);

    useLayoutEffect(() => {
        measure();
        return () => onScroll.cancel();
    }, [measure, onScroll, rowsSignature]);

    return { scrollContainerRef, onScroll };
};

export default useRowLoading;
