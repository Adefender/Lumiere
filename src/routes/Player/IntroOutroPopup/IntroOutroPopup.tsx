// Copyright (C) 2017-2025 Smart code 203358507

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import classNames from 'classnames';
import styles from './IntroOutroPopup.less';

type PopupType = 'recap' | 'intro' | 'ending' | 'next';

type Props = {
    onClick: () => void,
    onDismiss: () => void,
    className?: string,
    type: PopupType,
};

const IntroOutroPopup = ({ className, onClick, onDismiss, type }: Props) => {
    const { t } = useTranslation();

    const buttonLabel = useMemo(() => ({
        recap: 'Skip Recap',
        intro: t('PLAYER_SKIP_INTRO'),
        ending: t('PLAYER_SKIP_OUTRO'),
        next: 'Next Episode',
    })[type], [type, t]);

    return (
        <div className={classNames(className, styles['intro-outro-popup'])}>
            <Button className={styles['intro-outro-button']} onClick={onDismiss}>
                <div className={styles['label']}>{ t('PLAYER_NEXT_VIDEO_BUTTON_DISMISS') }</div>
            </Button>
            <Button className={styles['intro-outro-button']} onClick={onClick}>
                <Icon className={styles['icon']} name={'skip-forward'} />
                <div className={styles['label']}>
                    {buttonLabel}
                </div>
            </Button>
        </div>
    );
};

export default IntroOutroPopup;
