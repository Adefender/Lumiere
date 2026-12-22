// Copyright (C) 2017-2026 Smart code 203358507

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import classnames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import useTranslate from 'stremio/common/useTranslate';
import metaRowStyles from 'stremio/components/MetaRow/styles.less';
import { type RowLayout } from '../homeLayout/types';
import styles from './GridRow.less';

const ITEM_WIDTH: Record<RowLayout['size'], number> = {
    small: 130,
    medium: 175,
    large: 240,
};

type Props = {
    className?: string,
    title?: string,
    catalog: any,
    itemComponent: React.ElementType,
    notifications?: any,
    layout: RowLayout,
    landscape: boolean,
};

// Several lines of cards that wrap instead of scrolling sideways.
const GridRow = ({ className, title, catalog, itemComponent: ItemComponent, notifications, layout, landscape }: Props) => {
    const t = useTranslate();
    const containerRef = useRef<HTMLDivElement>(null);
    const [columns, setColumns] = useState(8);

    const items: any[] = useMemo(() => catalog?.items ?? catalog?.content?.content ?? [], [catalog]);
    const catalogTitle = title ?? t.catalogTitle(catalog);
    const href = catalog?.deepLinks?.discover ?? catalog?.deepLinks?.library;

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const target = ITEM_WIDTH[layout.size] * (landscape ? 1.8 : 1);
        const measure = () => {
            const width = container.clientWidth;
            if (width > 0) setColumns(Math.max(2, Math.round(width / target)));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(container);
        return () => observer.disconnect();
    }, [layout.size, landscape]);

    const visibleItems = items.slice(0, columns * Math.max(1, layout.lines));

    return (
        <div className={classnames(className, metaRowStyles['meta-row-container'])}>
            <div className={metaRowStyles['header-container']}>
                <div className={metaRowStyles['title-container']}>
                    {
                        typeof catalogTitle === 'string' && catalogTitle.length > 0 ?
                            <div className={metaRowStyles['title']} title={catalogTitle}>{catalogTitle}</div>
                            :
                            null
                    }
                </div>
                {
                    href ?
                        <Button className={metaRowStyles['see-all-container']} title={t.string('BUTTON_SEE_ALL')} href={href} tabIndex={-1}>
                            <div className={metaRowStyles['label']}>{t.string('BUTTON_SEE_ALL')}</div>
                            <Icon className={metaRowStyles['icon']} name={'chevron-forward'} />
                        </Button>
                        :
                        null
                }
            </div>
            <div
                ref={containerRef}
                className={styles['grid']}
                style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
                {visibleItems.map((item, index) => (
                    <ItemComponent
                        {...item}
                        key={item.id ?? item._id ?? index}
                        className={classnames(metaRowStyles['meta-item'], styles['grid-item'])}
                        notifications={notifications}
                    />
                ))}
            </div>
        </div>
    );
};

export default GridRow;
