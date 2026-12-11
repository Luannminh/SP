import React from 'react';
import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { formatPrice } from '../utils/format';
import { useCart } from '../context/CartContext';

export default function CartPage() {
    const { items, count, amount, updateQuantity, removeItem, clearCart } =
        useCart();

    if (items.length === 0) {
        return (
            <div className="container py-5">
                <h1 className="page-title text-center mb-3">Giỏ hàng</h1>

                <div className="empty-state">
                    <p className="empty-state__text mb-3">
                        Giỏ hàng đang trống.
                    </p>

                    <Link to="/san-pham"
                          className="btn btn-success">
                        Tiếp tục mua sắm
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="container py-4">
            <h1 className="page-title mb-1">Giỏ hàng</h1>

            <p className="section-subtitle mb-3">
                {count} sản phẩm trong giỏ
            </p>

            <div className="row g-4">
                <div className="col-12 col-lg-8">
                    <div className="cart-list">
                        {items.map((item) => (
                            <div className="cart-item"
                                 key={item.id}>
                                <div className="cart-item__media">
                                    <ProductImage src={item.image}
                                                  alt={item.name} />
                                </div>

                                <div className="cart-item__info">
                                    <Link to={`/san-pham/${item.id}`}
                                          className="cart-item__name">
                                        {item.name}
                                    </Link>

                                    <div className="cart-item__price">
                                        {formatPrice(item.price)}
                                    </div>

                                    <div className="cart-item__actions">
                                        <div className="qty-control qty-control--sm">
                                            <button type="button"
                                                    className="qty-control__btn"
                                                    aria-label="Giảm số lượng"
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.id,
                                                            item.quantity - 1,
                                                        )
                                                    }>
                                                −
                                            </button>

                                            <input type="number"
                                                   className="qty-control__input"
                                                   min={1}
                                                   step={1}
                                                   value={item.quantity}
                                                   aria-label="Số lượng"
                                                   onChange={(event) =>
                                                       updateQuantity(
                                                           item.id,
                                                           event.target.value,
                                                       )
                                                   } />

                                            <button type="button"
                                                    className="qty-control__btn"
                                                    aria-label="Tăng số lượng"
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.id,
                                                            item.quantity + 1,
                                                        )
                                                    }>
                                                +
                                            </button>
                                        </div>

                                        <button type="button"
                                                className="cart-item__remove"
                                                onClick={() =>
                                                    removeItem(item.id)
                                                }>
                                            ✕ Xóa
                                        </button>
                                    </div>
                                </div>

                                <div className="cart-item__subtotal">
                                    {formatPrice(
                                        item.price * item.quantity,
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="d-flex flex-wrap gap-2 mt-3">
                        <Link to="/san-pham"
                              className="btn btn-outline-success">
                            Tiếp tục mua sắm
                        </Link>

                        <button type="button"
                                className="btn btn-outline-secondary"
                                onClick={clearCart}>
                            Xóa giỏ hàng
                        </button>
                    </div>
                </div>

                <div className="col-12 col-lg-4">
                    <div className="cart-summary">
                        <h2 className="cart-summary__title">Tổng cộng</h2>

                        <div className="cart-summary__row">
                            <span>Tạm tính</span>
                            <span>{formatPrice(amount)}</span>
                        </div>

                        <div className="cart-summary__row">
                            <span>Phí ship</span>
                            <span>Tính khi đặt hàng</span>
                        </div>

                        <div className="cart-summary__row cart-summary__row--total">
                            <span>Tổng</span>
                            <span>{formatPrice(amount)}</span>
                        </div>

                        <p className="cart-summary__note">
                            Thanh toán khi nhận hàng (COD).
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
