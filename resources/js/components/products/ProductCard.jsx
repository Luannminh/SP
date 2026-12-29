import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import { requestMessage } from '../../services/shop';
import { getProduct } from '../../services/products';
import { formatPrice, productUrl, variantImage } from '../../storefront/catalog';

export function ProductCardPlaceholder() {
    return (
        <div className="dt-product dt-product--placeholder" aria-hidden="true">
            <div className="dt-product__media dt-media-placeholder" />
            <div className="dt-product__body"><span /><span /></div>
        </div>
    );
}

export default function ProductCard({ product, showActions = false, showBestseller = false, onAction }) {
    const hasPriceRange = product.price != null && Number(product.max_price) > Number(product.price);
    const image = product.image_preview_url ?? product.image_url;
    const detailUrl = productUrl(product.slug);
    const outOfStock = !Number(product.quantity);
    const [orderError, setOrderError] = useState('');
    const [busy, setBusy] = useState(false);
    const detailDialog = useRef(null);
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [activeImage, setActiveImage] = useState(image);
    const [thumbnailStart, setThumbnailStart] = useState(0);
    const [selectedVariant, setSelectedVariant] = useState(null);
    const visibleImages = (detail?.images ?? []).slice(thumbnailStart, thumbnailStart + 4);

    function selectVariant(variant, images) {
        const photo = variantImage(images, variant);
        setSelectedVariant(variant ?? null);
        setQuantity(variant?.stock > 0 ? 1 : 0);
        setActiveImage(photo?.url ?? image);
        setThumbnailStart(Math.max(0, images.indexOf(photo) - 3));
    }

    async function openDetails() {
        if (detail) selectVariant(selectedVariant, detail.images ?? []);
        detailDialog.current?.showModal();
        if (!detail) {
            setDetailLoading(true);
            try {
                const result = await getProduct(product.id);
                setDetail(result);
                const initial = result.variants?.find(item => item.stock > 0) ?? result.variants?.[0];
                selectVariant(initial, result.images ?? []);
            } catch { setDetail(null); } finally { setDetailLoading(false); }
        }
    }

    async function act(buyNow, amount = 1) {
        if (!onAction) return false;
        setBusy(true);
        setOrderError('');
        try {
            await onAction(buyNow, amount, selectedVariant?.id);
            return true;
        } catch (error) {
            setOrderError(requestMessage(error));
            return false;
        } finally {
            setBusy(false);
        }
    }

    return (
        <article className="dt-product">
            <div className="dt-product__media">
                <Link className="dt-product__media-link" to={detailUrl} aria-label={product.name} tabIndex={-1}>
                    {showBestseller && <span className="dt-product__bestseller">Bán chạy · Đã bán {Number(product.sold_quantity ?? 0).toLocaleString('vi-VN')}</span>}
                    {image ? <img src={image} alt="" loading={product.image_preview_url ? 'eager' : 'lazy'} decoding="async" /> : <span>Chưa có ảnh</span>}
                </Link>
                {showActions && <div className="dt-product__overlay">
                    <button className="dt-product__overlay-cart" type="button" disabled={busy || outOfStock || !onAction} aria-busy={busy || undefined} onClick={() => act(false)}>
                        {busy ? 'Đang thêm…' : (outOfStock ? 'Hết hàng' : 'Thêm vào giỏ')}
                    </button>
                    <button className="dt-product__overlay-view" type="button" onClick={openDetails} title="Xem chi tiết" aria-label="Xem chi tiết">
                        <Icon name="eye" />
                    </button>
                </div>}
            </div>
            <div className="dt-product__body">
                <h3><Link to={detailUrl}>{product.name}</Link></h3>
                <strong>{hasPriceRange && 'Từ '}{formatPrice(product.price)}</strong>
                {orderError && <p className="dt-product__error" role="alert">{orderError}</p>}
            </div>
            {showActions && <dialog className="dt-dialog dt-product-detail-dialog" ref={detailDialog} aria-labelledby={`product-title-${product.id}`} onClick={event => { if (event.target === event.currentTarget) detailDialog.current?.close(); }}>
                <form method="dialog"><button className="dt-dialog__close" type="submit" aria-label="Đóng">×</button></form>
                <div className="dt-product-detail-dialog__body">
                    <div className="dt-product-detail-dialog__gallery">
                        {activeImage && <img className="dt-product-detail-dialog__main-image" src={activeImage} alt={detail?.images?.find(item => item.url === activeImage)?.alt || product.name} />}
                        {detail?.images?.length > 1 && <div className="dt-product-detail-dialog__thumbnails" role="group" aria-label="Ảnh sản phẩm">{visibleImages.map((item, index) => <button type="button" key={`${item.url}-${thumbnailStart + index}`} aria-label={`Xem ảnh ${thumbnailStart + index + 1}`} aria-pressed={activeImage === item.url} onClick={() => setActiveImage(item.url)}><img src={item.url} alt="" /></button>)}{detail.images.length > 4 && <button className="dt-product-detail-dialog__thumb-next" type="button" aria-label="Xem thêm ảnh" onClick={() => setThumbnailStart(start => start + 4 >= detail.images.length ? 0 : start + 1)}><Icon name="chevronRight" /></button>}</div>}
                    </div>
                    <div className="dt-product-detail-dialog__info">
                        <h2 id={`product-title-${product.id}`}>{product.name}</h2>
                        <strong>{formatPrice(selectedVariant?.price ?? product.price)}</strong>
                        {detailLoading && <p role="status">Đang tải thông tin…</p>}
                        {detail?.variants?.length > 0 && <fieldset className="dt-product-detail-dialog__variants"><legend>{detail.variants.some(variant => /ml/i.test(variant.name)) ? 'Dung tích:' : 'Quy cách:'}</legend><div>{detail.variants.map(variant => <label key={variant.id}><input type="radio" name={`variant-${product.id}`} checked={selectedVariant?.id === variant.id} onChange={() => selectVariant(variant, detail.images ?? [])} /><span className="dt-product-detail-dialog__option"><i aria-hidden="true" />{variant.name}</span></label>)}</div></fieldset>}
                        {selectedVariant && <p className="dt-product-detail-dialog__stock">Số lượng tồn kho: <strong>{Number(selectedVariant.stock).toLocaleString('vi-VN')}</strong></p>}
                        {!detailLoading && !detail?.variants?.length && <p className="dt-product-detail-dialog__label">Quy cách: {product.category?.name || 'Sản phẩm'}</p>}
                        {orderError && <p role="alert">{orderError}</p>}
                        <div className="dt-product-detail-dialog__buyrow">
                            <div className="dt-product-detail-dialog__quantity" aria-label="Số lượng"><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(value => Math.max(1, value - 1))}>−</button><output>{quantity}</output><button type="button" aria-label="Tăng số lượng" disabled={selectedVariant && quantity >= Number(selectedVariant.stock)} onClick={() => setQuantity(value => Math.min(selectedVariant ? Number(selectedVariant.stock) : 99, value + 1))}>+</button></div>
                            <button className="dt-button dt-product__cart" type="button" disabled={busy || !(selectedVariant ? Number(selectedVariant.stock) : Number(product.quantity))} onClick={async () => { if (await act(false, quantity)) detailDialog.current?.close(); }}><Icon name="cartPlus" /> Thêm vào giỏ</button>
                        </div>
                        <Link className="dt-product-detail-dialog__link" to={detailUrl}>Xem chi tiết sản phẩm</Link>
                    </div>
                </div>
            </dialog>}
        </article>
    );
}
