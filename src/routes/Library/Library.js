// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const { useTranslation } = require('react-i18next');
const { useLocation, useParams, useNavigate } = require('react-router');
const { useSearchParams } = require('react-router-dom');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const NotFound = require('stremio/routes/NotFound');
const { useProfile, useNotifications, useOnScrollToBottom, withCoreSuspender } = require('stremio/common');
const { default: toPath } = require('stremio-router/toPath');
const { DelayedRenderer, Button, Image, MainNavBars, LibItem, MultiselectMenu, TextInput } = require('stremio/components');
const { default: Icon } = require('@stremio/stremio-icons/react');
const { default: Placeholder } = require('./Placeholder');
const useLibrary = require('./useLibrary');
const useSelectableInputs = require('./useSelectableInputs');
const { default: useLibraryView, SORT_KEYS, FILTER_KEYS } = require('./useLibraryView');
const { default: STRINGS } = require('./strings');
const styles = require('./styles');

const SCROLL_TO_BOTTOM_TRESHOLD = 400;

function withModel(Library) {
    const LibraryWithModel = () => {
        const location = useLocation();
        const model = React.useMemo(() => {
            return typeof location.pathname === 'string' ?
                location.pathname.match('/library') ?
                    'library'
                    :
                    location.pathname.match('/continuewatching') ?
                        'continue_watching'
                        :
                        null
                :
                null;
        }, [location?.pathname]);

        if (model === null) return <NotFound />;

        return <Library model={model} />;
    };
    LibraryWithModel.displayName = 'LibraryWithModel';
    return LibraryWithModel;
}

const Library = ({ model }) => {
    const { type } = useParams();
    const urlParams = React.useMemo(() => ({
        type
    }), [type]);
    const [queryParams] = useSearchParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const profile = useProfile();
    const notifications = useNotifications();
    const [library, loadNextPage] = useLibrary(model, urlParams, queryParams);
    const [typeSelect] = useSelectableInputs(library);
    const view = useLibraryView(library, loadNextPage, notifications);
    const scrollContainerRef = React.useRef(null);
    const searchRef = React.useRef(null);
    const onScrollToBottom = React.useCallback(() => {
        view.showMore();
    }, [view.showMore]);
    const sortOptions = React.useMemo(() => SORT_KEYS.map((value) => ({ value, label: STRINGS.sorts[value] })), []);
    const filterOptions = React.useMemo(() => FILTER_KEYS.map((value) => ({ value, label: STRINGS.filters[value] })), []);
    const onSearchChange = React.useCallback((event) => view.setQuery(event.target.value), [view.setQuery]);
    const onSearchKeyDown = React.useCallback((event) => {
        if (event.key === 'Escape' && view.query !== '') {
            event.stopPropagation();
            view.setQuery('');
        }
    }, [view.query, view.setQuery]);
    const clearSearch = React.useCallback(() => {
        view.setQuery('');
        searchRef.current?.focus();
    }, [view.setQuery]);
    // Ctrl+F or "/" jumps to the search box.
    React.useEffect(() => {
        const onKeyDown = (event) => {
            const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
            if ((event.ctrlKey && event.key.toLowerCase() === 'f') || (!typing && event.key === '/')) {
                event.preventDefault();
                searchRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
    React.useEffect(() => {
        if (scrollContainerRef.current !== null) {
            scrollContainerRef.current.scrollTop = 0;
        }
    }, [view.query, view.sort, view.filter]);
    const onScroll = useOnScrollToBottom(onScrollToBottom, SCROLL_TO_BOTTOM_TRESHOLD);
    React.useLayoutEffect(() => {
        if (scrollContainerRef.current !== null && library.selected && library.selected.request.page === 1 && library.catalog.length !== 0) {
            scrollContainerRef.current.scrollTop = 0;
        }
    }, [profile.auth, library.selected]);
    React.useEffect(() => {
        if (!library.selected?.type && typeSelect.value) {
            navigate(toPath(typeSelect.value));
        }
    }, [typeSelect.value, library.selected]);
    return (
        <MainNavBars className={styles['library-container']} route={model}>
            {
                profile.auth !== null ?
                    <div className={styles['library-content']}>
                        <div className={styles['selectable-inputs-container']}>
                            <label className={styles['search-input-container']}>
                                <Icon className={styles['search-icon']} name={'search'} />
                                <TextInput
                                    ref={searchRef}
                                    className={styles['search-input']}
                                    type={'text'}
                                    placeholder={STRINGS.searchPlaceholder}
                                    value={view.query}
                                    onChange={onSearchChange}
                                    onKeyDown={onSearchKeyDown}
                                />
                                {
                                    view.query !== '' ?
                                        <Button className={styles['search-clear']} title={STRINGS.clearSearch} onClick={clearSearch}>
                                            <Icon className={styles['search-clear-icon']} name={'close'} />
                                        </Button>
                                        :
                                        null
                                }
                            </label>
                            <MultiselectMenu {...typeSelect} className={styles['select-input-container']} />
                            <MultiselectMenu
                                className={styles['select-input-container']}
                                title={() => `${STRINGS.sortTitle}: ${STRINGS.sorts[view.sort]}`}
                                options={sortOptions}
                                value={view.sort}
                                onSelect={view.setSort}
                            />
                            <MultiselectMenu
                                className={styles['select-input-container']}
                                title={() => `${STRINGS.filterTitle}: ${STRINGS.filters[view.filter]}`}
                                options={filterOptions}
                                value={view.filter}
                                onSelect={view.setFilter}
                            />
                            <div className={styles['count-label']}>
                                {view.loadingAll ? STRINGS.loadingAll : STRINGS.count(view.shown, view.total)}
                            </div>
                        </div>
                        {
                            library.selected === null ?
                                <DelayedRenderer delay={500}>
                                    <div className={styles['message-container']}>
                                        <Image
                                            className={styles['image']}
                                            src={require('/assets/images/empty.png')}
                                            alt={' '}
                                        />
                                        <div className={styles['message-label']}>{model === 'library' ? t('LIBRARY_NOT_LOADED') : t('BOARD_CONTINUE_WATCHING_NOT_LOADED')}</div>
                                    </div>
                                </DelayedRenderer>
                                :
                                library.catalog.length === 0 ?
                                    <div className={styles['message-container']}>
                                        <Image
                                            className={styles['image']}
                                            src={require('/assets/images/empty.png')}
                                            alt={' '}
                                        />
                                        <div className={styles['message-label']}>{model === 'library' ? t('LIBRARY_EMPTY') : t('BOARD_CONTINUE_WATCHING_EMPTY')}</div>
                                    </div>
                                    :
                                    view.shown === 0 && !view.loadingAll ?
                                        <div className={styles['message-container']}>
                                            <div className={styles['message-label']}>{STRINGS.noMatches}</div>
                                        </div>
                                        :
                                        <div ref={scrollContainerRef} className={classnames(styles['meta-items-container'], 'animation-fade-in')} onScroll={onScroll}>
                                            {
                                                view.items.map((libItem) => (
                                                    <LibItem
                                                        {...libItem}
                                                        key={libItem._id}
                                                        notifications={notifications}
                                                        removable={model === 'library'}
                                                        detailsVideosFirst={model === 'library'}
                                                    />
                                                ))
                                            }
                                        </div>
                        }
                    </div>
                    :
                    <Placeholder />
            }
        </MainNavBars>
    );
};

Library.propTypes = {
    model: PropTypes.oneOf(['library', 'continue_watching']),
};

const LibraryFallback = ({ model }) => (
    <MainNavBars className={styles['library-container']} route={model} />
);

LibraryFallback.propTypes = Library.propTypes;

module.exports = withModel(withCoreSuspender(Library, LibraryFallback));
