// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useState } from 'react';
import classnames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { Button, MultiselectMenu, TextInput } from 'stremio/components';
import STRINGS from '../homeLayout/strings';
import { type RowLayout } from '../homeLayout/types';
import styles from './RowEditBar.less';

type Props = {
    title: string,
    placeholder: string,
    hidden: boolean,
    canHide: boolean,
    canRename: boolean,
    layout: RowLayout,
    allowFeatured: boolean,
    allowShape: boolean,
    isFirst: boolean,
    isLast: boolean,
    dragHandleRef: (element: HTMLElement | null) => void,
    dragHandleProps: Record<string, any>,
    onMove: (direction: -1 | 1) => void,
    onHiddenChange: (hidden: boolean) => void,
    onRename: (title: string | null) => void,
    onLayoutChange: (layout: Partial<RowLayout>) => void,
    // Only for add-on rows: whether the row's titles appear in Calendar.
    inCalendar?: boolean,
    onCalendarChange?: (inCalendar: boolean) => void,
};

const VIEW_OPTIONS = (allowFeatured: boolean) => (['row', 'grid', 'featured'] as const)
    .filter((view) => allowFeatured || view !== 'featured')
    .map((view) => ({ label: STRINGS.viewOptions[view], value: view }));

const SIZE_OPTIONS = (['small', 'medium', 'large'] as const).map((size) => ({ label: STRINGS.sizeOptions[size], value: size }));

const SHAPE_OPTIONS = (['auto', 'poster', 'landscape', 'square'] as const).map((shape) => ({ label: STRINGS.shapeOptions[shape], value: shape }));

const LINES_OPTIONS = [1, 2, 3, 4].map((lines) => ({ label: STRINGS.linesOption(lines), value: lines }));

const RowEditBar = ({
    title,
    placeholder,
    hidden,
    canHide,
    canRename,
    layout,
    allowFeatured,
    allowShape,
    isFirst,
    isLast,
    dragHandleRef,
    dragHandleProps,
    onMove,
    onHiddenChange,
    onRename,
    onLayoutChange,
    inCalendar = false,
    onCalendarChange,
}: Props) => {
    const [draft, setDraft] = useState(title);
    useEffect(() => setDraft(title), [title]);

    const commitTitle = () => {
        const value = draft.trim();
        if (value === title) return;
        onRename(value.length > 0 && value !== placeholder ? value : null);
    };

    return (
        <div className={classnames(styles['row-edit-bar'], { [styles['hidden']]: hidden })}>
            {/* A plain element: Button replaces pointer handlers with its long-press ones. */}
            <div
                ref={dragHandleRef}
                className={classnames(styles['icon-button'], styles['drag-handle'])}
                title={STRINGS.drag}
                {...dragHandleProps}
                aria-label={STRINGS.drag}
            >
                <Icon className={styles['icon']} name={'drag-handle'} />
            </div>
            <div className={styles['move-buttons']}>
                <Button className={styles['icon-button']} title={STRINGS.moveUp} aria-label={STRINGS.moveUp} disabled={isFirst} onClick={() => onMove(-1)}>
                    <Icon className={styles['icon']} name={'chevron-up'} />
                </Button>
                <Button className={styles['icon-button']} title={STRINGS.moveDown} aria-label={STRINGS.moveDown} disabled={isLast} onClick={() => onMove(1)}>
                    <Icon className={styles['icon']} name={'chevron-down'} />
                </Button>
            </div>
            {
                canRename ?
                    <TextInput
                        className={styles['title-input']}
                        value={draft}
                        placeholder={placeholder}
                        aria-label={STRINGS.rename}
                        title={STRINGS.rename}
                        onChange={(event) => setDraft(event.target.value)}
                        onBlur={commitTitle}
                        onSubmit={(event) => (event.target as HTMLInputElement).blur()}
                    />
                    :
                    <div className={styles['title']}>{title}</div>
            }
            {
                hidden ?
                    <div className={styles['hidden-label']}>{STRINGS.hidden}</div>
                    :
                    <div className={styles['layout-controls']}>
                        <MultiselectMenu
                            className={styles['menu']}
                            portal={true}
                            title={() => `${STRINGS.view}: ${STRINGS.viewOptions[layout.view]}`}
                            options={VIEW_OPTIONS(allowFeatured)}
                            value={layout.view}
                            onSelect={(view: RowLayout['view']) => onLayoutChange({ view })}
                        />
                        {
                            layout.view !== 'featured' ?
                                <MultiselectMenu
                                    className={styles['menu']}
                                    portal={true}
                                    title={() => `${STRINGS.size}: ${STRINGS.sizeOptions[layout.size]}`}
                                    options={SIZE_OPTIONS}
                                    value={layout.size}
                                    onSelect={(size: RowLayout['size']) => onLayoutChange({ size })}
                                />
                                :
                                null
                        }
                        {
                            allowShape && layout.view !== 'featured' ?
                                <MultiselectMenu
                                    className={styles['menu']}
                                    portal={true}
                                    title={() => `${STRINGS.shape}: ${STRINGS.shapeOptions[layout.shape]}`}
                                    options={SHAPE_OPTIONS}
                                    value={layout.shape}
                                    onSelect={(shape: RowLayout['shape']) => onLayoutChange({ shape })}
                                />
                                :
                                null
                        }
                        {
                            layout.view === 'grid' ?
                                <MultiselectMenu
                                    className={styles['menu']}
                                    portal={true}
                                    title={() => `${STRINGS.lines}: ${layout.lines}`}
                                    options={LINES_OPTIONS}
                                    value={layout.lines}
                                    onSelect={(lines: number) => onLayoutChange({ lines })}
                                />
                                :
                                null
                        }
                    </div>
            }
            {
                typeof onCalendarChange === 'function' ?
                    <Button
                        className={classnames(styles['icon-button'], styles['calendar'], { [styles['on']]: inCalendar })}
                        title={inCalendar ? STRINGS.removeFromCalendar : STRINGS.addToCalendar}
                        aria-label={inCalendar ? STRINGS.removeFromCalendar : STRINGS.addToCalendar}
                        aria-pressed={inCalendar}
                        onClick={() => onCalendarChange(!inCalendar)}
                    >
                        <Icon className={styles['icon']} name={'calendar'} />
                    </Button>
                    :
                    null
            }
            {
                canHide ?
                    <Button
                        className={classnames(styles['icon-button'], styles['visibility'])}
                        title={hidden ? STRINGS.show : STRINGS.hide}
                        aria-label={hidden ? STRINGS.show : STRINGS.hide}
                        onClick={() => onHiddenChange(!hidden)}
                    >
                        <Icon className={styles['icon']} name={hidden ? 'eye-off' : 'eye'} />
                    </Button>
                    :
                    null
            }
        </div>
    );
};

export default RowEditBar;
