import React from 'react';
import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import { formatPrice } from '../utils/format';

/**
 * Ô sản phẩm trong lưới: ảnh, tên, giá.
 */
export default function ProductCard({ product }) {
    return (
        <div className="col-6 col-md-4 col-lg-3 mb-4">
            <Link
                to={`/san-pham/${product.id}`}
                className="product-card card h-100 border-0 shadow-sm text-decoration-none"
            >
                <div className="product-card__media">
                    <ProductImage
                        src={product.image}
                        alt={product.name}
                        className="product-card__image"
                    />

                    {Number(product.stock) === 0 && (
                        <span className="product-card__sold-out">Hết hàng</span>
                    )}
                </div>

                <div className="card-body d-flex flex-column">
                    <h3 className="product-card__name">{product.name}</h3>

                    {product.spec && (
                        <p className="product-card__spec">{product.spec}</p>
                    )}

                    <div className="product-card__price mt-auto">
                        {formatPrice(product.price)}
                    </div>
                </div>
            </Link>
        </div>
    );
}
