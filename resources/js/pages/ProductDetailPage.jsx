import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductReviews from '../components/products/ProductReviews';
import { getProduct } from '../services/products';
import { requestMessage } from '../services/shop';
import { catalogUrl, formatPrice, variantImage } from '../storefront/catalog';

function ProductInformation({ product }) {
    const tabs = [
        { id: 'description', label: 'Mô tả sản phẩm', content: product.description },
        { id: 'ingredients', label: 'Thành phần', content: product.ingredients },
        { id: 'usage', label: 'Hướng dẫn sử dụng', content: product.usage_instructions },
        { id: 'reviews', label: 'Đánh giá' },
    ];
    const [activeTab, setActiveTab] = useState(0);
    const tabButtons = useRef([]);

    function handleTabKey(event, index) {
        const destinations = {
            ArrowLeft: (index + tabs.length - 1) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        const next = destinations[event.key];
        setActiveTab(next);
        tabButtons.current[next].focus();
    }

    return (
        <section className="dt-detail__information" aria-label="Thông tin sản phẩm">
            <div className="dt-detail__tabs" role="tablist" aria-label="Nội dung chi tiết">
                {tabs.map(({ id, label }, index) => (
                    <button
                        key={id}
                        id={`dt-detail-tab-${id}`}
                        ref={element => { tabButtons.current[index] = element; }}
                        type="button"
                        role="tab"
                        aria-controls={`dt-detail-panel-${id}`}
                        aria-selected={index === activeTab}
                        tabIndex={index === activeTab ? 0 : -1}
                        onClick={() => setActiveTab(index)}
                        onKeyDown={event => handleTabKey(event, index)}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="dt-detail__panels">
                {tabs.map(({ id, content }, index) => (
                    <div
                        key={id}
                        id={`dt-detail-panel-${id}`}
                        role="tabpanel"
                        aria-labelledby={`dt-detail-tab-${id}`}
                        tabIndex={0}
                        hidden={index !== activeTab}
                    >
                        {id === 'reviews' ? (
                            index === activeTab && <ProductReviews productId={product.id} />
                        ) : (
                            <p>{content?.trim() ? content : 'Đang cập nhật'}</p>
                        )}
                    </div>
                ))}
            </div>
        </section>
    );
}

function ProductOverview({ product, onOrder }) {
    const images = product.images ?? [];
    const variants = product.variants ?? [];
    const [variant, setVariant] = useState(() => variants.find(item => item.stock > 0) ?? variants[0]);
    const [activeImage, setActiveImage] = useState(() => variantImage(images, variant));
    const stock = Math.max(0, Number(variant?.stock ?? 0));
    const [quantity, setQuantity] = useState(stock > 0 ? 1 : 0);
    const [busy, setBusy] = useState(false);
    const [orderError, setOrderError] = useState('');
    async function order(buyNow) {
        setBusy(true);
        setOrderError('');
        try {
            await onOrder(variant.id, quantity, buyNow);
        } catch (error) {
            setOrderError(requestMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="dt-detail__overview">
            <div className="dt-detail__gallery">
                <div className="dt-detail__main-image">
                    {activeImage ? (
                        <img src={activeImage.url} alt={activeImage.alt || product.name} fetchPriority="high" />
                    ) : <p>Đang cập nhật ảnh sản phẩm</p>}
                </div>
                {images.length > 1 && (
                    <div className="dt-detail__thumbnails" role="group" aria-label="Ảnh sản phẩm">
                        {images.map((image, index) => (
                            <button
                                key={image.id ?? image.url}
                                type="button"
                                aria-label={`Xem ảnh ${index + 1}`}
                                aria-pressed={image === activeImage}
                                onClick={() => setActiveImage(image)}
                            >
                                <img src={image.url} alt="" loading="lazy" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="dt-detail__summary">
                <h1>{product.name}</h1>
                <p className="dt-detail__price" aria-live="polite">{formatPrice(variant?.price ?? product.price)}</p>
                {product.short_description?.trim() && (
                    <p className="dt-detail__description">{product.short_description}</p>
                )}

                {variants.length > 0 && (
                    <fieldset className="dt-detail__variants">
                        <legend>Quy cách</legend>
                        <div>
                            {variants.map(item => (
                                <label key={item.id}>
                                    <input
                                        className="visually-hidden"
                                        type="radio"
                                        name="product-variant"
                                        checked={item === variant}
                                        onChange={() => {
                                            setVariant(item);
                                            setActiveImage(variantImage(images, item));
                                            setQuantity(item.stock > 0 ? 1 : 0);
                                        }}
                                    />
                                    <span>{item.name}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                )}

                <div className="dt-detail__quantity">
                    <span id="dt-detail-quantity">Số lượng</span>
                    <div role="group" aria-labelledby="dt-detail-quantity">
                        <button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(count => Math.max(1, count - 1))}><Icon name="dash" /></button>
                        <output>{quantity}</output>
                        <button type="button" aria-label="Tăng số lượng" disabled={quantity >= stock} onClick={() => setQuantity(count => Math.min(stock, count + 1))}><Icon name="plus" /></button>
                    </div>
                    {variant && <span className="dt-detail__stock">Tồn kho: {stock.toLocaleString('vi-VN')}</span>}
                    {variant && stock === 0 && <span role="status">Hết hàng</span>}
                </div>

                <div className="dt-detail__actions">
                    <button className="dt-button dt-detail__cart" type="button" aria-haspopup="dialog" disabled={busy || quantity === 0} onClick={() => order(false)}>
                        <Icon name="cartPlus" />
                        Thêm vào giỏ hàng
                    </button>
                    <button className="dt-button dt-detail__buy" type="button" disabled={busy || quantity === 0} onClick={() => order(true)}>Mua ngay</button>
                </div>
                {orderError && <p role="alert">{orderError}</p>}
            </div>
        </div>
    );
}

export default function ProductDetailPage({ productId, catalogStatus, onOrder }) {
    const [detail, setDetail] = useState({ product: null, status: 'loading' });

    useEffect(() => {
        if (productId == null) return;

        const controller = new AbortController();
        getProduct(productId, controller.signal)
            .then(product => {
                if (!controller.signal.aborted) setDetail({ product, status: 'ready' });
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setDetail({ product: null, status: error.response?.status === 404 ? 'missing' : 'error' });
                }
            });

        return () => controller.abort();
    }, [productId]);

    const { product } = detail;
    const status = catalogStatus !== 'ready' ? catalogStatus : (productId == null ? 'missing' : detail.status);
    const feedback = {
        loading: 'Đang tải sản phẩm…',
        error: 'Không thể tải chi tiết sản phẩm.',
        missing: 'Không tìm thấy sản phẩm',
    }[status];

    return (
        <main className="dt-detail">
            <nav className="dt-detail__breadcrumb" aria-label="Đường dẫn điều hướng">
                <ol className="dt-shell">
                    <li><Link to="/">Trang chủ</Link></li>
                    <li><Link to={catalogUrl()}>Sản phẩm</Link></li>
                    <li aria-current="page">{product?.name ?? 'Chi tiết sản phẩm'}</li>
                </ol>
            </nav>
            <div className="dt-shell dt-main">
                {product ? (
                    <>
                        <ProductOverview product={product} onOrder={onOrder} />
                        <section className="dt-shipping-strip" aria-label="Giao hàng và thanh toán">
                            <div><span><Icon name="truck" /></span><p><strong>Miễn phí vận chuyển</strong><small>Đơn từ 1 triệu</small></p></div>
                            <div><span><Icon name="arrowCounterclockwise" /></span><p><strong>Đổi trả trong 7 ngày</strong></p></div>
                            <div><span><Icon name="shieldCheck" /></span><p><strong>Thanh toán an toàn</strong></p></div>
                        </section>
                        <ProductInformation product={product} />
                    </>
                ) : (
                    <div className="dt-detail__missing">
                        <h1 role={status === 'error' ? 'alert' : 'status'}>{feedback}</h1>
                        {status !== 'loading' && <Link to={catalogUrl()} className="dt-text-button">Xem tất cả sản phẩm</Link>}
                    </div>
                )}
            </div>
            <div className="dt-catalog__foot">
                <img src="/image/background/footer_banner_page.png" alt="" width="1792" height="96" />
            </div>
        </main>
    );
}
