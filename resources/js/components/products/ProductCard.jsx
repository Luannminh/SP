import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import { requestMessage } from '../../services/shop';
import { formatPrice, productUrl } from '../../storefront/catalog';

export function ProductCardPlaceholder() {
    return (
        <div className="dt-product dt-product--placeholder" aria-hidden="true">
            <div className="dt-product__media dt-media-placeholder" />
            <div className="dt-product__body">
                <span />
                <span />
            </div>
        </div>
    );
}

export default function ProductCard({ product, onAction }) {
    const hasPriceRange = product.price != null && Number(product.max_price) > Number(product.price);
    const image = product.image_preview_url ?? product.image_url;
    const detailUrl = productUrl(product.slug);
    const outOfStock = !Number(product.quantity);
    const [orderError, setOrderError] = useState('');
    const [busy, setBusy] = useState(false);

    async function addToCart() {
        if (!onAction) return;
        setBusy(true);
        setOrderError('');
        try {
            await onAction(false);
        } catch (error) {
            setOrderError(requestMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return (
        <article className="dt-product">
            <div className="dt-product__media">
                <Link className="dt-product__media-link" to={detailUrl} aria-label={product.name} tabIndex={-1}>
                    {image ? (
                        <img src={image} alt="" loading={product.image_preview_url ? 'eager' : 'lazy'} decoding="async" />
                    ) : <span>Chưa có ảnh</span>}
                </Link>
                <div className="dt-product__overlay">
                    <button
                        className="dt-product__overlay-cart"
                        type="button"
                        disabled={busy || outOfStock || !onAction}
                        aria-busy={busy || undefined}
                        onClick={addToCart}
                    >
                        {busy ? 'Đang thêm…' : (outOfStock ? 'Hết hàng' : 'Thêm vào giỏ')}
                    </button>
                    <Link
                        className="dt-product__overlay-view"
                        to={detailUrl}
                        title="Xem chi tiết"
                        aria-label="Xem chi tiết"
                    >
                        <Icon name="eye" />
                    </Link>
                </div>
            </div>
            <div className="dt-product__body">
                <h3>
                    <Link to={detailUrl}>{product.name}</Link>
                </h3>
                <strong>{hasPriceRange && 'Từ '}{formatPrice(product.price)}</strong>
                {orderError && <p className="dt-product__error" role="alert">{orderError}</p>}
            </div>
        </article>
    );
}
