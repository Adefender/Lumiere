// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classnames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import Button from 'stremio/components/Button';
import Logo from 'stremio/components/Logo';
import MalProgressBadge from 'stremio/components/MalProgressBadge';
import useTranslate from 'stremio/common/useTranslate';
import getMetaDetailsHref from 'stremio/common/getMetaDetailsHref';
import getReleaseYear from 'stremio/common/getReleaseYear';
import metaRowStyles from 'stremio/components/MetaRow/styles.less';
import STRINGS from '../homeLayout/strings';
import styles from './FeaturedRow.less';

const MetaRow = require('stremio/components/MetaRow');

const HERO_ITEMS = 10;

type Props = {
    className?: string,
    title?: string,
    catalog: any,
    itemComponent: React.ElementType,
    notifications?: any,
    // Maps an item to the fields the hero shows (backdrop, logo, description).
    heroFor?: (item: any) => any,
    catalogIndex?: number,
    hasMore?: boolean,
    loadingMore?: boolean,
    onLoadNextPage?: (index: number) => void,
};

// One large highlighted title with backdrop and description, above a normal row.
const FeaturedRow = ({ className, title, catalog, itemComponent, notifications, heroFor, catalogIndex, hasMore, loadingMore, onLoadNextPage }: Props) => {
    const { t } = useTranslation();
    const translate = useTranslate();
    const items: MetaItemPreviewCatalogsWithExtra[] = useMemo(() => catalog?.content?.content ?? catalog?.items ?? [], [catalog]);
    const [heroIndex, setHeroIndex] = useState(0);
    const heroCount = Math.min(items.length, HERO_ITEMS);
    const heroItem = items[Math.min(heroIndex, Math.max(0, items.length - 1))];
    const hero = useMemo(() => (heroItem && heroFor ? heroFor(heroItem) : heroItem), [heroItem, heroFor]);
    const catalogTitle = title ?? translate.catalogTitle(catalog);
    const href = catalog?.deepLinks?.discover ?? catalog?.deepLinks?.library;

    useEffect(() => {
        if (heroIndex >= heroCount) setHeroIndex(0);
    }, [heroIndex, heroCount]);

    // The strip below the hero has no header of its own.
    const stripCatalog = useMemo(() => ({ ...catalog, deepLinks: undefined }), [catalog]);

    if (!hero) return null;

    const deepLinks = hero.deepLinks ?? {};
    const detailsHref = getMetaDetailsHref(deepLinks);
    const watchHref = deepLinks.player ?? deepLinks.metaDetailsStreams ?? deepLinks.metaDetailsVideos ?? null;
    const facts = [hero.releaseInfo || getReleaseYear(hero.released), hero.runtime].filter((fact) => typeof fact === 'string' && fact.length > 0);
    const backdrop = hero.background ?? hero.poster;
    // The sharp backdrop may not exist: fall back to the add-on's own, then the poster.
    const onBackdropError = (event: React.SyntheticEvent<HTMLImageElement>) => {
        const image = event.currentTarget;
        const sources = [backdrop, heroItem?.background, heroItem?.poster]
            .filter((src, index, all): src is string => typeof src === 'string' && src.length > 0 && all.indexOf(src) === index);
        const next = Number(image.dataset.fallback ?? 0) + 1;
        if (next < sources.length) {
            image.dataset.fallback = String(next);
            image.src = sources[next];
        }
    };

    return (
        <div className={classnames(className, metaRowStyles['meta-row-container'], styles['featured-row'])}>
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
                        <Button className={metaRowStyles['see-all-container']} title={translate.string('BUTTON_SEE_ALL')} href={href} tabIndex={-1}>
                            <div className={metaRowStyles['label']}>{translate.string('BUTTON_SEE_ALL')}</div>
                            <Icon className={metaRowStyles['icon']} name={'chevron-forward'} />
                        </Button>
                        :
                        null
                }
            </div>
            <div className={styles['hero']}>
                {
                    typeof backdrop === 'string' && backdrop.length > 0 ?
                        <img key={backdrop} className={styles['backdrop']} src={backdrop} alt={''} onError={onBackdropError} />
                        :
                        null
                }
                <div className={styles['shade']} />
                <div className={styles['content']}>
                    <Button className={styles['title']} href={detailsHref ?? undefined} title={hero.name}>
                        <Logo className={styles['logo']} logo={hero.logo} name={hero.name} />
                    </Button>
                    {
                        facts.length > 0 ?
                            <div className={styles['facts']}>{facts.join(' · ')}</div>
                            :
                            null
                    }
                    <MalProgressBadge href={detailsHref} name={hero.name} poster={heroItem?.poster} />
                    {
                        typeof hero.description === 'string' && hero.description.length > 0 ?
                            <p className={styles['description']}>{hero.description}</p>
                            :
                            null
                    }
                    <div className={styles['actions']}>
                        {
                            watchHref !== null ?
                                <Button className={styles['watch']} href={watchHref}>
                                    <Icon className={styles['icon']} name={'play'} />
                                    <div className={styles['label']}>{t('BOARD_SPOTLIGHT_WATCH')}</div>
                                </Button>
                                :
                                null
                        }
                        {
                            detailsHref !== null ?
                                <Button className={styles['details']} href={detailsHref}>
                                    <div className={styles['label']}>{STRINGS.details}</div>
                                </Button>
                                :
                                null
                        }
                    </div>
                </div>
                {
                    heroCount > 1 ?
                        <div className={styles['pager']}>
                            <Button className={styles['pager-button']} aria-label={STRINGS.previous} onClick={() => setHeroIndex((heroIndex - 1 + heroCount) % heroCount)}>
                                <Icon className={styles['icon']} name={'chevron-back'} />
                            </Button>
                            <div className={styles['pager-count']}>{`${heroIndex + 1} / ${heroCount}`}</div>
                            <Button className={styles['pager-button']} aria-label={STRINGS.next} onClick={() => setHeroIndex((heroIndex + 1) % heroCount)}>
                                <Icon className={styles['icon']} name={'chevron-forward'} />
                            </Button>
                        </div>
                        :
                        null
                }
            </div>
            <MetaRow
                className={styles['strip']}
                title={''}
                catalog={stripCatalog}
                itemComponent={itemComponent}
                notifications={notifications}
                scrollable={true}
                catalogIndex={catalogIndex}
                onLoadNextPage={onLoadNextPage}
                hasMore={hasMore}
                loadingMore={loadingMore}
            />
        </div>
    );
};

export default FeaturedRow;
