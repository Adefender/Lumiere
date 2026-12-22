// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const classnames = require('classnames');
const { DndContext, MeasuringStrategy, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } = require('@dnd-kit/core');
const { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates } = require('@dnd-kit/sortable');
const { restrictToVerticalAxis } = require('@dnd-kit/modifiers');
const { default: Icon } = require('@stremio/stremio-icons/react');
const useTranslate = require('stremio/common/useTranslate');
const { useStreamingServer, useNotifications, withCoreSuspender, useProfile } = require('stremio/common');
const { default: useSettings } = require('stremio/common/useSettings');
const { default: useDownloads } = require('stremio/common/useDownloads');
const { default: useOnline } = require('stremio/common/useOnline');
const { Button, ContinueWatchingItem, EventModal, LiveTvContinueWatchingItem, MainNavBars, MetaItem, MultiselectMenu, Toggle } = require('stremio/components');
const { default: useHomeRows } = require('./homeLayout/useHomeRows');
const { default: useRowLoading } = require('./homeLayout/useRowLoading');
const { default: STRINGS } = require('./homeLayout/strings');
const { default: SortableRow } = require('./HomeRows/SortableRow');
const { default: RowEditBar } = require('./HomeRows/RowEditBar');
const { CatalogRowContent, BuiltinRowContent, effectiveShape, rowDensity } = require('./HomeRows/RowContent');
const useBoard = require('./useBoard');
const useContinueWatchingPreview = require('./useContinueWatchingPreview');
const { default: useLiveTvContinueWatching } = require('./useLiveTvContinueWatching');
const { default: Spotlight, Placeholder: SpotlightPlaceholder } = require('./Spotlight');
const { default: useContinueWatchingSpotlight } = require('./homeLayout/useContinueWatchingSpotlight');
const { imdbIdOf } = require('./homeLayout/artwork');
const { syncCalendarSources } = require('stremio/common/calendarSources');
const { default: useScrolledPast } = require('./Spotlight/useScrolledPast');
const styles = require('./styles');
const { default: StreamingServerWarning } = require('./StreamingServerWarning');
const { default: WelcomeSupportersModal } = require('stremio/components/WelcomeSupportersModal');
const { default: RemoteNotification } = require('stremio/components/RemoteNotification');

const THRESHOLD = 5;

const SPOTLIGHT_SOURCE_OPTIONS = Object.entries(STRINGS.spotlightSourceOptions).map(([value, label]) => ({ value, label }));

const Board = () => {
    const t = useTranslate();
    const streamingServer = useStreamingServer();
    const continueWatchingPreview = useContinueWatchingPreview();
    const liveTvContinueWatching = useLiveTvContinueWatching();
    const [board, loadBoardRows, loadNextPage] = useBoard();
    const notifications = useNotifications();
    const profile = useProfile();
    const [, updateSettings] = useSettings();
    // Spotlight on/off is Stremio's own synced setting (also in Settings > Interface).
    const spotlightEnabled = profile.settings.boardSpotlight?.enabled === true;
    const toggleSpotlight = React.useCallback(() => {
        updateSettings({ boardSpotlight: { ...profile.settings.boardSpotlight, enabled: !spotlightEnabled } });
    }, [updateSettings, profile.settings.boardSpotlight, spotlightEnabled]);
    const online = useOnline();
    const downloads = useDownloads(false);
    const downloadedTitles = React.useMemo(() => {
        return downloads.titles.filter(({ meta, items }) => meta !== null && items.some(({ status }) => status === 'Finished'));
    }, [downloads.titles]);
    const continueWatching = React.useMemo(() => ({
        ...continueWatchingPreview,
        items: continueWatchingPreview.items.map((item) => {
            const downloaded = item.state.videoId !== null ?
                downloads.itemsByVideoId.get(item.state.videoId)?.status === 'Finished'
                :
                downloadedTitles.some(({ meta }) => meta.id === item._id);
            return { ...item, downloaded, dimmed: !online && downloads.canAdd && !downloaded };
        }),
    }), [continueWatchingPreview, downloadedTitles, downloads.itemsByVideoId, online, downloads.canAdd]);
    const downloadsCatalog = React.useMemo(() => ({
        items: downloadedTitles.map(({ meta, images, deepLinks }) => ({
            id: meta.id,
            type: meta.type,
            name: meta.name,
            poster: images.poster,
            posterShape: 'poster',
            deepLinks,
        })),
        deepLinks: { library: '#/downloads' },
    }), [downloadedTitles]);
    const liveTvCatalog = React.useMemo(() => ({
        items: (Array.isArray(liveTvContinueWatching.items) ? liveTvContinueWatching.items : [])
            .map((item) => ({ ...item, posterShape: 'landscape' })),
    }), [liveTvContinueWatching.items]);
    const [editing, setEditing] = React.useState(false);
    const [dragging, setDragging] = React.useState(false);
    const availableBuiltins = React.useMemo(() => ({
        'continue-watching': continueWatchingPreview.items.length > 0,
        'downloads': !online && downloadsCatalog.items.length > 0,
        'live-tv': liveTvCatalog.items.length > 0,
    }), [continueWatchingPreview.items.length, online, downloadsCatalog.items.length, liveTvCatalog.items.length]);
    const builtinTitles = React.useMemo(() => ({
        'continue-watching': t.string('BOARD_CONTINUE_WATCHING'),
        'downloads': t.string('DOWNLOADS'),
        'live-tv': t.string('BOARD_CONTINUE_WATCHING_LIVE'),
    }), [t.string]);
    const catalogLabel = React.useCallback((addon, catalog) => {
        return t.catalogTitle({ addon, id: catalog.id, name: catalog.name, type: catalog.type }) ?? `${addon.manifest.name} - ${catalog.id}`;
    }, [t.catalogTitle]);
    const homeRows = useHomeRows({
        catalogs: board.catalogs,
        availableBuiltins,
        builtinTitles,
        catalogLabel,
    });
    const spotlightFromWatching = homeRows.spotlightSource === 'continue-watching';
    const watchingSpotlightItems = useContinueWatchingSpotlight(continueWatchingPreview.items, spotlightEnabled && spotlightFromWatching);
    // Saves the IMDb IDs of rows chosen for Calendar, whenever they load.
    React.useEffect(() => {
        const loaded = {};
        homeRows.rows.forEach((row) => {
            if (row.kind === 'catalog' && homeRows.calendarRows.includes(row.key) && row.catalog?.content?.type === 'Ready') {
                loaded[row.key] = {
                    title: homeRows.titleOf(row),
                    ids: Array.from(new Set(row.catalog.content.content.map(imdbIdOf).filter((id) => id !== null))),
                };
            }
        });
        syncCalendarSources(homeRows.calendarRows, loaded);
    }, [homeRows.rows, homeRows.calendarRows, homeRows.titleOf]);
    const catalogSpotlightItems = board.spotlight?.type === 'Ready' ? board.spotlight.content : [];
    const spotlightItems = spotlightFromWatching ? watchingSpotlightItems : catalogSpotlightItems;
    // On, but its catalogs returned nothing (e.g. the default catalogs come from an add-on that is not installed).
    const spotlightEmpty = !spotlightFromWatching && spotlightEnabled && board.spotlight?.type === 'Ready' && spotlightItems.length === 0;
    const spotlightVisible = spotlightItems.length > 0 || (!spotlightFromWatching && board.spotlight?.type === 'Loading');
    const showStreamingServerWarning = React.useMemo(() => {
        return streamingServer.settings !== null && streamingServer.settings.type === 'Err' && (
            isNaN(profile.settings.streamingServerWarningDismissed.getTime()) ||
            profile.settings.streamingServerWarningDismissed.getTime() < Date.now());
    }, [profile.settings, streamingServer.settings]);
    const visibleRows = React.useMemo(() => {
        return homeRows.rows.filter((row) => {
            if (editing) return true;
            if (row.hidden) return false;
            return row.kind === 'builtin' || row.catalog?.content?.type !== 'Err' || row.catalog.content.content !== 'EmptyContent';
        });
    }, [homeRows.rows, editing]);
    const rowsSignature = React.useMemo(() => {
        return visibleRows.map((row) => `${row.key}:${row.layout.view}:${row.hidden ? 1 : 0}`).join('|') + (editing ? ':edit' : '');
    }, [visibleRows, editing]);
    const { scrollContainerRef, onScroll } = useRowLoading({
        loadRange: loadBoardRows,
        preloadRows: THRESHOLD,
        rowsSignature,
    });
    const spotlightSentinelRef = React.useRef(null);
    const scrolledPastSpotlight = useScrolledPast(spotlightSentinelRef, scrollContainerRef, spotlightItems.length > 0);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );
    const onDragStart = React.useCallback(() => setDragging(true), []);
    const onDragCancel = React.useCallback(() => setDragging(false), []);
    const { moveRow, rows: allRows } = homeRows;
    const onDragEnd = React.useCallback(({ active, over }) => {
        setDragging(false);
        if (over && active.id !== over.id) {
            moveRow(active.id, allRows.findIndex((row) => row.key === over.id));
        }
    }, [moveRow, allRows]);
    const builtinRowProps = React.useCallback((row) => {
        switch (row.id) {
            case 'continue-watching':
                return { catalog: continueWatching, itemComponent: ContinueWatchingItem, notifications, landscape: false };
            case 'downloads':
                return { catalog: downloadsCatalog, itemComponent: MetaItem, landscape: false };
            case 'live-tv':
                return { catalog: liveTvCatalog, itemComponent: LiveTvContinueWatchingItem, notifications, landscape: true };
            default:
                return null;
        }
    }, [continueWatching, downloadsCatalog, liveTvCatalog, notifications]);
    const renderRowContent = (row) => {
        if (row.hidden) return null;
        if (row.kind === 'builtin') {
            const rowProps = builtinRowProps(row);
            if (rowProps === null || rowProps.catalog.items.length === 0) return null;
            return <BuiltinRowContent title={homeRows.titleOf(row)} layout={row.layout} {...rowProps} />;
        }
        if (row.catalog === null) return null;
        return <CatalogRowContent title={row.customTitle ?? undefined} catalog={row.catalog} catalogIndex={row.catalogIndex} layout={row.layout} loadNextPage={loadNextPage} />;
    };
    const rowClassName = (row) => {
        let shape = 'poster';
        if (row.kind === 'builtin') {
            shape = row.id === 'live-tv' ? 'landscape' : 'poster';
        } else if (row.catalog !== null) {
            const items = row.catalog.content?.type === 'Ready' ? row.catalog.content.content : null;
            shape = effectiveShape(row.layout, items);
        }
        return classnames(styles['board-row'], styles[`board-row-${shape}`], {
            [styles['continue-watching-row']]: row.kind === 'builtin' && row.id === 'continue-watching',
        });
    };
    return (
        <div className={styles['board-container']}>
            <EventModal />
            <RemoteNotification catalogs={board.catalogs} watching={continueWatchingPreview.items} />
            <MainNavBars className={classnames(styles['board-content-container'], { [styles['with-spotlight']]: spotlightVisible, [styles['scrolled']]: scrolledPastSpotlight })} route={'board'}>
                <div ref={scrollContainerRef} className={classnames(styles['board-content'], { [styles['editing']]: editing, [styles['dragging-rows']]: dragging })} onScroll={onScroll}>
                    {
                        spotlightItems.length > 0 ?
                            <Spotlight
                                key={spotlightItems[0].id}
                                className={styles['board-spotlight']}
                                items={spotlightItems}
                                sentinelRef={spotlightSentinelRef}
                            />
                            :
                            spotlightVisible ?
                                <SpotlightPlaceholder className={styles['board-spotlight']} />
                                :
                                null
                    }
                    {
                        editing ?
                            <div className={styles['edit-toolbar']}>
                                <div className={styles['edit-heading']}>
                                    <div className={styles['edit-title']}>{STRINGS.editTitle}</div>
                                    <div className={styles['edit-hint']}>{STRINGS.editHint}</div>
                                </div>
                                <div className={styles['spotlight-controls']}>
                                    <Toggle
                                        className={styles['spotlight-toggle']}
                                        checked={spotlightEnabled}
                                        title={STRINGS.spotlightHint}
                                        onClick={toggleSpotlight}
                                    >
                                        <div className={styles['label']}>{STRINGS.spotlight}</div>
                                    </Toggle>
                                    <MultiselectMenu
                                        className={styles['spotlight-source']}
                                        portal={true}
                                        title={() => `${STRINGS.spotlightSource}: ${STRINGS.spotlightSourceOptions[homeRows.spotlightSource]}`}
                                        options={SPOTLIGHT_SOURCE_OPTIONS}
                                        value={homeRows.spotlightSource}
                                        onSelect={homeRows.setSpotlightSource}
                                    />
                                    {
                                        spotlightFromWatching ?
                                            null
                                            :
                                            <Button className={styles['spotlight-link']} href={'#/settings/interface'} title={STRINGS.spotlightHint}>
                                                {spotlightEmpty ? STRINGS.spotlightEmpty : STRINGS.spotlightChoose}
                                            </Button>
                                    }
                                </div>
                                <Button className={styles['edit-button']} onClick={homeRows.resetLayout}>
                                    <Icon className={styles['icon']} name={'reset'} />
                                    <div className={styles['label']}>{STRINGS.reset}</div>
                                </Button>
                                <Button className={classnames(styles['edit-button'], styles['primary'])} onClick={() => setEditing(false)}>
                                    <Icon className={styles['icon']} name={'checkmark'} />
                                    <div className={styles['label']}>{STRINGS.done}</div>
                                </Button>
                            </div>
                            :
                            null
                    }
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        modifiers={[restrictToVerticalAxis]}
                        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
                        onDragStart={onDragStart}
                        onDragCancel={onDragCancel}
                        onDragEnd={onDragEnd}
                    >
                        <SortableContext items={visibleRows.map((row) => row.key)} strategy={verticalListSortingStrategy}>
                            {visibleRows.map((row, index) => (
                                <SortableRow
                                    key={row.key}
                                    id={row.key}
                                    disabled={!editing}
                                    catalogIndex={row.kind === 'catalog' ? row.catalogIndex : null}
                                    className={rowClassName(row)}
                                    style={{ '--row-density': rowDensity(row.layout) }}
                                >
                                    {({ dragHandleRef, dragHandleProps }) => (
                                        <React.Fragment>
                                            {
                                                editing ?
                                                    <RowEditBar
                                                        title={homeRows.titleOf(row)}
                                                        placeholder={row.kind === 'builtin' ? builtinTitles[row.id] : row.defaultTitle}
                                                        hidden={row.hidden}
                                                        canHide={true}
                                                        canRename={true}
                                                        layout={row.layout}
                                                        allowFeatured={row.kind === 'catalog' || row.id !== 'live-tv'}
                                                        allowShape={row.kind === 'catalog' || row.id !== 'live-tv'}
                                                        isFirst={index === 0}
                                                        isLast={index === visibleRows.length - 1}
                                                        dragHandleRef={dragHandleRef}
                                                        dragHandleProps={dragHandleProps}
                                                        onMove={(direction) => homeRows.moveRow(row.key, index + direction)}
                                                        onHiddenChange={(hidden) => homeRows.setHidden(row, hidden)}
                                                        onRename={(title) => homeRows.setTitle(row, title)}
                                                        onLayoutChange={(layout) => homeRows.setLayout(row.key, layout)}
                                                        inCalendar={homeRows.calendarRows.includes(row.key)}
                                                        onCalendarChange={row.kind === 'catalog' ? (on) => homeRows.setInCalendar(row.key, on) : undefined}
                                                    />
                                                    :
                                                    null
                                            }
                                            <div className={styles['row-body']}>
                                                {renderRowContent(row)}
                                            </div>
                                        </React.Fragment>
                                    )}
                                </SortableRow>
                            ))}
                        </SortableContext>
                    </DndContext>
                    {
                        !editing ?
                            <div className={styles['customize-container']}>
                                <Button className={styles['customize-button']} onClick={() => setEditing(true)}>
                                    <Icon className={styles['icon']} name={'edit'} />
                                    <div className={styles['label']}>{STRINGS.customize}</div>
                                </Button>
                            </div>
                            :
                            null
                    }
                </div>
            </MainNavBars>
            {
                showStreamingServerWarning ?
                    <StreamingServerWarning className={styles['board-warning-container']} />
                    :
                    null
            }
            <WelcomeSupportersModal />
        </div>
    );
};

const BoardFallback = () => (
    <div className={styles['board-container']}>
        <MainNavBars className={styles['board-content-container']} route={'board'} />
    </div>
);

module.exports = withCoreSuspender(Board, BoardFallback);
