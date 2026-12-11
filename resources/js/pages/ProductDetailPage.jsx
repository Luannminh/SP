import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchProduct } from '../services/catalog';
import ProductImage from '../components/ProductImage';
import { formatPrice } from '../utils/format';
import { useCart } from '../context/CartContext';

function clampQuantity(value, stock) {
    let quantity = Math.floor(Number(value));

    if (!Number.isFinite(quantity) || quantity < 1) {
        quantity = 1;
    }

    if (Number.isFinite(stock) && quantity > stock) {
        quantity = stock;
    }

    return quantity;
}

export default function ProductDetailPage() {
    const { productId } = useParams();
    const { addItem } = useCart();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [addedMessage, setAddedMessage] = useState('');

    useEffect(() => {
        let cancelled = false;

        setLoading(true);
        setNotFound(false);
        setProduct(null);
        setQuantity(1);
        setAddedMessage('');

        fetchProduct(productId)
            .then((result) => {
                if (!cancelled) {
                    setProduct(result.product);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setNotFound(true);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [productId]);

    const stock = product ? product.stock : null;
    const isOutOfStock = Number(stock) === 0;

    const changeQuantity = (nextValue) => {
        setQuantity(clampQuantity(nextValue, stock));
        setAddedMessage('');
    };

    const handleAddToCart = () => {
        if (!product || isOutOfStock) {
            return;
        }

        const safeQuantity = clampQuantity(quantity, stock);
        setQuantity(safeQuantity);
        addItem(product, safeQuantity);
        setAddedMessage(
            `Đã thêm ${safeQuantity} × "${product.name}" vào giỏ hàng.`,
        );
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-success"
                     role="status">
                    <span className="visually-hidden">Đang tải...</span>
                </div>
            </div>
        );
    }

    if (notFound || !product) {
        return (
            <div className="container py-5 text-center">
                <h1 className="page-title">Không tìm thấy sản phẩm</h1>

                <p className="section-subtitle">
                    Sản phẩm này không tồn tại hoặc đã ngừng bán.
                </p>

                <Link to="/san-pham"
                      className="btn btn-success mt-2">
                    Xem tất cả sản phẩm
                </Link>
            </div>
        );
    }

    const gallery = product.images.length > 0 ? product.images : [product.image];

    return (
        <div className="container py-4">
            <nav aria-label="Đường dẫn"
                 className="breadcrumbs mb-3">
                <Link to="/">Trang chủ</Link>
                <span aria-hidden="true"> / </span>
                <Link to="/san-pham">Tất cả sản phẩm</Link>
                <span aria-hidden="true"> / </span>
                <span className="current">{product.name}</span>
            </nav>

            <div className="row g-4 detail-layout">
                <div className="col-12 col-lg-6">
                    <div className="detail-gallery">
                        <ProductImage src={gallery[0]}
                                      alt={product.name}
                                      className="detail-gallery__main" />
                    </div>

                    {gallery.length > 1 && (
                        <div className="d-flex gap-2 mt-2 flex-wrap">
                            {gallery.map((url, index) => (
                                <div className="detail-gallery__thumb"
                                     key={`${url}-${index}`}>
                                    <ProductImage src={url}
                                                  alt={`${product.name} ${index + 1}`} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="col-12 col-lg-6">
                    <h1 className="detail-title">{product.name}</h1>

                    <div className="detail-price">
                        {formatPrice(product.price)}
                    </div>

                    {product.spec && (
                        <p className="detail-spec mb-2">
                            <strong>Quy cách:</strong> {product.spec}
                        </p>
                    )}

                    <p className={`detail-stock ${isOutOfStock ? 'out' : ''}`}>
                        {isOutOfStock ? 'Hết hàng' : 'Còn hàng'}
                    </p>

                    <div className="detail-description">
                        <h2 className="detail-description__title">
                            Mô tả sản phẩm
                        </h2>

                        <p className="mb-0">{product.description}</p>
                    </div>

                    <div className="detail-buy-box">
                        <div className="detail-quantity">
                            <label htmlFor="product-quantity"
                                   className="detail-quantity__label">
                                Số lượng
                            </label>

                            <div className="qty-control">
                                <button type="button"
                                        className="qty-control__btn"
                                        aria-label="Giảm số lượng"
                                        onClick={() =>
                                            changeQuantity(quantity - 1)
                                        }
                                        disabled={isOutOfStock}>
                                    −
                                </button>

                                <input id="product-quantity"
                                       type="number"
                                       className="qty-control__input"
                                       min={1}
                                       max={stock ?? undefined}
                                       step={1}
                                       value={quantity}
                                       disabled={isOutOfStock}
                                       onChange={(event) =>
                                           changeQuantity(event.target.value)
                                       }
                                       onBlur={(event) =>
                                           changeQuantity(event.target.value)
                                       } />

                                <button type="button"
                                        className="qty-control__btn"
                                        aria-label="Tăng số lượng"
                                        onClick={() =>
                                            changeQuantity(quantity + 1)
                                        }
                                        disabled={isOutOfStock}>
                                    +
                                </button>
                            </div>
                        </div>

                        <button type="button"
                                className="btn btn-add-cart"
                                onClick={handleAddToCart}
                                disabled={isOutOfStock}>
                            {isOutOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}
                        </button>
                    </div>

                    {addedMessage && (
                        <div className="added-confirmation"
                             role="status">
                            ✓ {addedMessage}{' '}

                            <Link to="/gio-hang">Xem giỏ hàng</Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
