// Copyright (C) 2017-2026 Smart code 203358507

import React, { useState } from 'react';
import classNames from 'classnames';
import styles from './Views.less';

type Props = {
    className?: string,
    src: string | null,
    title: string,
    source?: 'library' | 'row',
    children?: React.ReactNode,
};

// A poster with the show's name as a fallback, outlined by where the show comes from.
const Poster = ({ className, src, title, source, children }: Props) => {
    const [broken, setBroken] = useState(false);
    return (
        <div className={classNames(className, styles['poster'], source && styles[`source-${source}`])} title={title}>
            {
                src && !broken ?
                    <img className={styles['poster-image']} src={src} alt={''} loading={'lazy'} onError={() => setBroken(true)} />
                    :
                    <div className={styles['poster-fallback']}>{title}</div>
            }
            {children}
        </div>
    );
};

export default Poster;
