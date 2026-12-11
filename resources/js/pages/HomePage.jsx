import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts } from '../services/catalog';
import ProductCard from '../components/ProductCard';

const TRUST_ITEMS = [
    {
        icon: '🚚',
        title: 'Giao hàng toàn quốc',
        text: 'Đóng gói cẩn thận, theo dõi đơn mọi lúc',
    },
    {
        icon: '💵',
        title: 'Thanh toán COD',
        text: 'Trả tiền khi nhận được hàng',
    },
    {
        icon: '🌿',
        title: '100% tự nhiên',
        text: 'Nguyên liệu chọn lọc, an toàn sức khoẻ',
    },
];

export default function HomePage() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        fetchProducts()
            .then((result) => {
                if (!cancelled) {
                    setProducts(result.products);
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
    }, []);

    // Ưu tiên sản phẩm có cờ nổi bật (dữ liệu mẫu); nếu nguồn API
    // không cung cấp cờ này thì lấy 8 sản phẩm đầu tiên.
    const explicitlyFeatured = products.filter((product) => product.featured);
    const featured = (
        explicitlyFeatured.length > 0 ? explicitlyFeatured : products
    ).slice(0, 8);

    return (
        <>
            <section className="hero-banner">
                <div className="hero-banner__overlay"></div>

                <div className="container hero-banner__content">
                    <div className="hero-banner__text">
                        <p className="hero-banner__eyebrow">
                            DT FOOD – SỨC KHOẺ BẮT ĐẦU TỪ THIÊN NHIÊN
                        </p>

                        <h1 className="hero-banner__title">
                            Tổ yến &amp; rong nho –
                            <br />
                            quà sức khoẻ mỗi ngày
                        </h1>

                        <p className="hero-banner__subtitle">
                            Yến trứng tiện lợi, rong nho Okinawa và thực phẩm
                            dinh dưỡng cho cả gia đình. Giao hàng toàn quốc,
                            thanh toán COD.
                        </p>

                        <div className="d-flex flex-wrap gap-3">
                            <Link to="/san-pham"
                                  className="btn btn-hero">
                                Khám phá ngay
                            </Link>

                            <Link to="/gio-hang"
                                  className="btn btn-hero-outline">
                                Xem giỏ hàng
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="container">
                <div className="row g-3 justify-content-center text-center py-4">
                    {TRUST_ITEMS.map((item) => (
                        <div className="col-12 col-md-4"
                             key={item.title}>
                            <div className="trust-item">
                                <span className="trust-item__icon"
                                      aria-hidden="true">
                                    {item.icon}
                                </span>

                                <div>
                                    <p className="trust-item__title mb-1">
                                        {item.title}
                                    </p>

                                    <p className="trust-item__text mb-0">
                                        {item.text}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="container pb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                    <div>
                        <h2 className="section-title mb-1">
                            Sản phẩm nổi bật
                        </h2>

                        <p className="section-subtitle mb-0">
                            Những món bán chạy được yêu thích nhất
                        </p>
                    </div>

                    <Link to="/san-pham"
                          className="section-more">
                        Xem tất cả →
                    </Link>
                </div>

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-success"
                             role="status">
                            <span className="visually-hidden">Đang tải...</span>
                        </div>
                    </div>
                ) : (
                    <div className="row">
                        {featured.map((product) => (
                            <ProductCard product={product}
                                         key={product.id} />
                        ))}
                    </div>
                )}

                {!loading && featured.length === 0 && (
                    <div className="alert alert-info">
                        Chưa có sản phẩm nổi bật.
                    </div>
                )}
            </section>
        </>
    );
}
