import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard, { ProductCardPlaceholder } from '../components/products/ProductCard';
import { catalogUrl, normalize } from '../storefront/catalog';

const priceRanges = [
    { label: 'Dưới 100.000 ₫', min: 0, max: 100_000 },
    { label: '100.000 ₫ đến dưới 300.000 ₫', min: 100_000, max: 300_000 },
    { label: '300.000 ₫ đến dưới 1.000.000 ₫', min: 300_000, max: 1_000_000 },
    { label: 'Từ 1.000.000 ₫', min: 1_000_000, max: Infinity },
];

function toggleFilter(setSelection, value) {
    setSelection(current => current.includes(value)
        ? current.filter(item => item !== value)
        : [...current, value]);
}

export default function ProductsPage({ products, categories, category, query, status, onSearch, onProductAction }) {
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [selectedPrices, setSelectedPrices] = useState([]);
    const [selectedBrands, setSelectedBrands] = useState([]);
    const [term, setTerm] = useState(query);
    const [batches, setBatches] = useState(1);
    const [columns, setColumns] = useState(() => matchMedia('(max-width: 740px)').matches ? 2 : 3);
    const limit = batches * columns * 3;
    useEffect(() => {
        const media = matchMedia('(max-width: 740px)');
        function update() { setColumns(media.matches ? 2 : 3); }
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, []);
    const activeCategory = categories.find(item => item.slug === category);
    const brands = [...new Set(products.map(product => product.brand).filter(Boolean))].sort();
    const searchTerms = normalize(query).split(' ').filter(Boolean);
    const visibleProducts = products.filter(product => {
        const normalizedName = normalize(product.name);
        return (
        (!activeCategory || product.category?.slug === activeCategory.slug)
        && searchTerms.every(term => normalizedName.includes(term))
        && (!selectedBrands.length || selectedBrands.includes(product.brand))
        && (!selectedPrices.length || (product.price != null
            && selectedPrices.some(range => product.price >= range.min && product.price < range.max)))
        );
    });
    const remainingCount = visibleProducts.length - limit;
    const resultText = {
        loading: 'Đang tải sản phẩm…',
        error: 'Không thể tải danh sách sản phẩm.',
        ready: visibleProducts.length ? `${visibleProducts.length} sản phẩm` : 'Không tìm thấy sản phẩm phù hợp.',
    }[status];

    return (
        <>
            <main className="dt-catalog">
                <header className="dt-catalog__head">
                    <img src="/image/background/head_banner_page.png" alt="" width="1916" height="792" fetchPriority="high" />
                    <h1>{activeCategory?.name ?? 'Tất cả sản phẩm'}</h1>
                </header>

                <div className="dt-shell dt-main dt-catalog__body">
                    <aside className="dt-filters" aria-label="Bộ lọc sản phẩm">
                        <button
                            type="button"
                            className="dt-filters__toggle dropdown-toggle"
                            aria-expanded={filtersOpen}
                            aria-controls="dt-product-filters"
                            onClick={() => setFiltersOpen(open => !open)}
                        >
                            Bộ lọc
                        </button>
                        <div id="dt-product-filters" className="dt-filters__content">
                            <nav aria-labelledby="dt-filter-categories">
                                <h2 id="dt-filter-categories">Danh mục</h2>
                                <ul className="dt-filters__category-list">
                                    <li><Link to={catalogUrl('', query)} aria-current={!activeCategory ? 'page' : undefined}>Tất cả sản phẩm</Link></li>
                                    {categories.map(item => (
                                        <li key={item.slug}>
                                            <Link to={catalogUrl(item.slug, query)} aria-current={activeCategory === item ? 'page' : undefined}>{item.name}</Link>
                                        </li>
                                    ))}
                                </ul>
                                <select
                                    className="form-select dt-filters__category-select"
                                    aria-labelledby="dt-filter-categories"
                                    value={activeCategory?.slug ?? ''}
                                    onChange={event => onSearch(event.target.value, query)}
                                >
                                    <option value="">Tất cả sản phẩm</option>
                                    {categories.map(item => (
                                        <option key={item.slug} value={item.slug}>{item.name}</option>
                                    ))}
                                </select>
                            </nav>

                            <fieldset>
                                <legend>Khoảng giá</legend>
                                {priceRanges.map(range => (
                                    <label key={range.min}>
                                        <input type="checkbox" checked={selectedPrices.includes(range)} onChange={() => { setBatches(1); toggleFilter(setSelectedPrices, range); }} />
                                        {range.label}
                                    </label>
                                ))}
                            </fieldset>

                            <fieldset>
                                <legend>Thương hiệu</legend>
                                {brands.map(brand => (
                                    <label key={brand}>
                                        <input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => { setBatches(1); toggleFilter(setSelectedBrands, brand); }} />
                                        {brand}
                                    </label>
                                ))}
                            </fieldset>

                            {(selectedPrices.length > 0 || selectedBrands.length > 0) && (
                                <button type="button" className="dt-text-button" onClick={() => {
                                    setSelectedPrices([]);
                                    setSelectedBrands([]);
                                    setBatches(1);
                                }}>
                                    Xóa bộ lọc
                                </button>
                            )}
                        </div>
                    </aside>

                    <section aria-label="Danh sách sản phẩm">
                        {searchTerms.length > 0 && <p className="dt-feedback">Tìm theo tên sản phẩm “{query}”</p>}
                        <div className="dt-catalog-toolbar">
                            <p className="dt-feedback dt-catalog__results" role={status === 'error' ? 'alert' : 'status'}>{resultText}</p>
                            <form role="search" onSubmit={event => { event.preventDefault(); onSearch(category, term); }}>
                                <input type="search" aria-label="Tìm sản phẩm" placeholder="Tìm sản phẩm…" value={term} onChange={event => setTerm(event.target.value)} />
                                <button className="dt-outline-button" type="submit">Tìm</button>
                            </form>
                        </div>
                        <div className="dt-grid dt-catalog__grid" aria-busy={status === 'loading'}>
                            {status === 'loading' && Array.from({ length: columns * 3 }, (_, index) => <ProductCardPlaceholder key={index} />)}
                            {visibleProducts.slice(0, limit).map(product => (
                                <ProductCard key={product.id} product={product} showActions onAction={(buyNow, quantity, variantId) => onProductAction(product, buyNow, quantity, variantId)} />
                            ))}
                        </div>
                        {remainingCount > 0 && (
                            <div className="dt-view-more">
                                <button className="dt-outline-button" type="button" onClick={() => setBatches(count => count + 1)}>
                                    Xem thêm ({remainingCount} sản phẩm)
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            </main>
            <footer className="dt-catalog__foot">
                <img src="/image/background/footer_banner_page.png" alt="" width="1792" height="96" />
            </footer>
        </>
    );
}
