import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard, { ProductCardPlaceholder } from '../components/products/ProductCard';
import HeroBanner from '../components/storefront/HeroBanner';
import { catalogUrl, featuredProducts } from '../storefront/catalog';

export default function HomePage({ products, categories, status, onShop, onProductAction }) {
    const featured = featuredProducts(products);

    return (
        <main>
            <HeroBanner onShop={onShop} />
            <div className="dt-shell dt-main">
                <section id="danh-muc" className="dt-section" aria-labelledby="dt-category-title">
                    <div className="dt-section__heading dt-section__heading--center">
                        <h2 id="dt-category-title">Danh mục sản phẩm</h2>
                        <Link className="dt-text-button" to={catalogUrl()}>Xem tất cả <Icon name="arrowRight" /></Link>
                    </div>
                    <div className="dt-category-grid dt-category-grid--row" aria-busy={status === 'loading'}>
                        {status === 'loading' && Array.from({ length: 4 }, (_, index) => (
                            <div className="dt-category" key={index} aria-hidden="true">
                                <span className="dt-category__photo dt-media-placeholder" />
                            </div>
                        ))}
                        {categories.map(category => (
                            <Link className="dt-category" key={category.slug} to={catalogUrl(category.slug)}>
                                <span className="dt-category__photo" aria-hidden="true">
                                    {category.image && <img src={category.image} alt="" loading={category.imagePreview ? 'eager' : 'lazy'} decoding="async" />}
                                </span>
                                <strong>{category.name}</strong>
                            </Link>
                        ))}
                    </div>
                </section>

                <section className="dt-section" id="san-pham" aria-labelledby="dt-products-title">
                    <div className="dt-section__heading">
                        <h2 id="dt-products-title">Sản phẩm nổi bật</h2>
                        <Link className="dt-text-button" to={catalogUrl()}>Xem tất cả <Icon name="arrowRight" /></Link>
                    </div>
                    {status === 'loading' && <p className="dt-feedback" role="status">Đang tải sản phẩm…</p>}
                    {status === 'error' && <p className="dt-feedback" role="alert">Không thể tải danh mục và sản phẩm.</p>}
                    {status === 'ready' && featured.length === 0 && <p className="dt-feedback">Chưa có sản phẩm nổi bật.</p>}
                    <div className="dt-grid" aria-busy={status === 'loading'}>
                        {status === 'loading' && Array.from({ length: 4 }, (_, index) => <ProductCardPlaceholder key={index} />)}
                        {featured.map(product => <ProductCard key={product.id} product={product} showActions showBestseller onAction={(buyNow, quantity, variantId) => onProductAction(product, buyNow, quantity, variantId)} />)}
                    </div>
                </section>
            </div>
        </main>
    );
}
