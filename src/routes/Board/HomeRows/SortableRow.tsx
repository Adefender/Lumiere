// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import classnames from 'classnames';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import styles from './SortableRow.less';

type DragHandle = {
    dragHandleRef: (element: HTMLElement | null) => void,
    dragHandleProps: Record<string, any>,
};

type Props = {
    id: string,
    disabled: boolean,
    catalogIndex: number | null,
    className?: string,
    style?: React.CSSProperties,
    children: (handle: DragHandle) => React.ReactNode,
};

// A home screen row that can be dragged in edit mode. It is a direct child of the
// board's scroll container and carries the core catalog index for lazy loading.
const SortableRow = ({ id, disabled, catalogIndex, className, style, children }: Props) => {
    const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id, disabled });

    return (
        <div
            ref={setNodeRef}
            data-catalog-index={catalogIndex !== null ? catalogIndex : undefined}
            className={classnames(className, styles['sortable-row'], { [styles['dragging']]: isDragging })}
            style={{
                ...style,
                transform: CSS.Translate.toString(transform),
                transition,
            }}
        >
            {children({ dragHandleRef: setActivatorNodeRef, dragHandleProps: { ...attributes, ...listeners } })}
        </div>
    );
};

export default SortableRow;
