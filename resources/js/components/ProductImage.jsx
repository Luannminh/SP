import React, { useState } from 'react';

/**
 * Ảnh sản phẩm: có fallback sang ô màu + chữ cái đầu khi chưa có ảnh
 * hoặc ảnh lỗi (API chưa có hình).
 */
export default function ProductImage({ src, alt, className = '' }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        const initial = (alt || 'S').trim().charAt(0).toUpperCase();

        return (
            <div
                className={`product-image-fallback ${className}`}
                role="img"
                aria-label={alt || 'Sản phẩm'}
            >
                <span>{initial}</span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt || ''}
            className={className}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
}
