import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../Icon';
import { normalize, searchProducts } from '../../storefront/catalog';

const historyKey = 'dt.catalog.recentSearches';
const limit = 8;

function readHistory() {
    try {
        const items = JSON.parse(localStorage.getItem(historyKey));
        return Array.isArray(items)
            ? items.filter(item => typeof item === 'string' && normalize(item)).slice(0, limit)
            : [];
    } catch {
        return [];
    }
}

export default function CatalogSearch({ products, query, status, onSearch }) {
    const [term, setTerm] = useState(query);
    const [recent, setRecent] = useState(readHistory);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const list = useRef(null);
    const history = !normalize(term);
    const options = useMemo(() => history
        ? recent.map(name => ({ name }))
        : searchProducts(products, term).slice(0, limit), [history, recent, products, term]);
    const expanded = open && (history ? recent.length > 0 : status === 'ready');

    useEffect(() => {
        if (expanded && active >= 0) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
    }, [expanded, active]);

    function saveHistory(items) {
        setRecent(items);
        try {
            if (items.length) localStorage.setItem(historyKey, JSON.stringify(items));
            else localStorage.removeItem(historyKey);
        } catch {
            // Search still works when browser storage is disabled.
        }
    }

    function close() {
        setOpen(false);
        setActive(-1);
    }

    function submit(value) {
        const text = value.trim();
        const key = normalize(text);
        if (key) {
            const other = recent.filter(item => normalize(item) !== key);
            saveHistory([text, ...other].slice(0, limit));
        }
        close();
        setTerm(text);
        onSearch(text);
    }

    function handleKey(event) {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape' && expanded) {
            event.preventDefault();
            close();
        } else if (event.key === 'Enter' && expanded && options[active]) {
            event.preventDefault();
            submit(options[active].name);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            if (!options.length) return;
            const next = event.key === 'ArrowDown'
                ? (active + 1) % options.length
                : active <= 0 ? options.length - 1 : active - 1;
            setActive(next);
        }
    }

    return (
        <form role="search" className="dt-catalog-search"
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
            onSubmit={event => { event.preventDefault(); submit(term); }}>
            <div className="dt-catalog-search__field">
                <Icon name="search" />
                <input type="search" role="combobox" aria-label="Tìm sản phẩm" placeholder="Tìm sản phẩm…"
                    autoComplete="off" aria-autocomplete="list" aria-expanded={expanded}
                    aria-controls={expanded ? 'dt-search-options' : undefined}
                    aria-activedescendant={expanded && options[active] ? `dt-search-option-${active}` : undefined}
                    value={term} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
                    onKeyDown={handleKey} onChange={event => {
                        setTerm(event.target.value);
                        setActive(-1);
                        setOpen(true);
                    }} />
            </div>
            <button className="dt-outline-button" type="submit">Tìm</button>
            {expanded && (
                <div className="dt-catalog-search__panel" onMouseDown={event => event.preventDefault()}>
                    <div className="dt-catalog-search__head">
                        <span id="dt-search-label">{history ? 'Tìm kiếm gần đây' : 'Sản phẩm gợi ý'}</span>
                        {history && <button type="button" onClick={() => { saveHistory([]); close(); }}>Xóa lịch sử</button>}
                    </div>
                    <ul role="listbox" id="dt-search-options" aria-labelledby="dt-search-label" ref={list}>
                        {options.map((item, index) => {
                            const { name } = item;
                            const image = item.image_preview_url || item.image_url;
                            return (
                                <li key={item.id ?? name} id={`dt-search-option-${index}`} role="option"
                                    aria-selected={index === active} onClick={() => submit(name)}>
                                    {image ? <img src={image} alt="" width="40" height="40" />
                                        : <Icon name={history ? 'clockHistory' : 'search'} />}
                                    <span>{name}</span>
                                </li>
                            );
                        })}
                    </ul>
                    {!options.length && <p role="status">Không tìm thấy sản phẩm phù hợp.</p>}
                </div>
            )}
        </form>
    );
}
