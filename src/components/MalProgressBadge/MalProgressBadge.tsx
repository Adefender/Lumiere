// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import classNames from 'classnames';
import { type MalEntry, idFromHref, progressOfEpisode, progressOfTitle, useMalEntries } from 'stremio/common/malProgress';
import styles from './MalProgressBadge.less';

const label = ({ watched, total }: MalEntry) => `MyAnimeList: ${watched} of ${total ?? '?'} episodes watched`;

type BadgeProps = {
    className?: string,
    entry: MalEntry | null,
};

const Badge = ({ className, entry }: BadgeProps) => (
    entry !== null ?
        <div className={classNames(className, styles['mal-progress-badge'])} title={label(entry)} aria-label={label(entry)}>
            {`${entry.watched}/${entry.total ?? '?'}`}
        </div>
        :
        null
);

type TitleProps = {
    className?: string,
    id?: string | null,
    // Used when there is no id.
    href?: string | null,
    name?: string | null,
    poster?: unknown,
};

// Episodes watched on MyAnimeList, for a whole show. Nothing when it isn't on the list.
const MalProgressBadge = ({ className, id, href, name, poster }: TitleProps) => {
    const entries = useMalEntries();
    const showId = id ?? idFromHref(href);
    return <Badge className={className} entry={showId ? progressOfTitle(entries, showId, name, poster) : null} />;
};

type EpisodeProps = {
    className?: string,
    episode: { showId: string, season: number | null, episode: number | null },
};

// The same for the season that an episode belongs to.
export const MalEpisodeBadge = ({ className, episode }: EpisodeProps) => {
    const entries = useMalEntries();
    return <Badge className={className} entry={progressOfEpisode(entries, episode.showId, episode.season, episode.episode)} />;
};

export default MalProgressBadge;
