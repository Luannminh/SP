import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchProducts } from '../services/catalog';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';

const PER_PAGE = 12;

function normalize(text) {
    return String(text ?? '')
        .toLowerCase()
        .normalize('NFC')
        .trim();
}

export default function ProductListPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [products, setProducts] = useState([]);
    const [source, setSource] = useState('api');
    const [loading, setLoading] = useState(true);

    const keyword = searchParams.get('q') ?? '';
    const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);

    useEffect(() => {
        let cancelled = false;

        fetchProducts()
            .then((result) => {
                if (!cancelled) {
                    setProducts(result.products);
                    setSource(result.source);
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

    const filtered = useMemo(() => {
        const query = normalize(keyword);

        if (!query) {
            return products;
        }

        return products.filter((product) =>
            normalize(product.name).includes(query),
        );
    }, [products, keyword]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const page = Math.min(currentPage, totalPages);
    const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    const updateParam = (patch) => {
        const next = new URLSearchParams(searchParams);

        Object.entries(patch).forEach(([key, value]) => {
            if (value === null || value === undefined || value === '') {
                next.delete(key);
            } else {
                next.set(key, String(value));
            }
        });

        setSearchParams(next, { replace: true });
    };

    return (
        <div className="container py-4">
            <nav aria-label="Đường dẫn"
                 className="breadcrumbs mb-2">
                <span>Trang chủ</span>
                <span aria-hidden="true"> / </span>
                <span className="current">Tất cả sản phẩm</span>
            </nav>

            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
                <div>
                    <h1 className="page-title mb-1">Tất cả sản phẩm</h1>

                    <p className="section-subtitle mb-0">
                        {loading
                            ? 'Đang tải dữ liệu...'
                            : `${filtered.length} sản phẩm`}
                    </p>
                </div>

                <div className="list-toolbar">
                    <label className="visually-hidden"
                           htmlFor="product-search">
                        Tìm sản phẩm theo tên
                    </label>

                    <div className="input-group list-search">
                        <input id="product-search"
                               type="search"
                               className="form-control"
                               placeholder="Tìm sản phẩm theo tên..."
                               value={keyword}
                               onChange={(event) =>
                                   updateParam({
                                       q: event.target.value,
                                       page: null,
                                   })
                               } />

                        <span className="input-group-text border-start-0">
                            🔍
                        </span>
                    </div>
                </div>
            </div>

            {source === 'sqlite' && !loading && (
                <div className="demo-badge">
                    Đang đọc từ database SQLite (dev) – dữ liệu bảng giá DT Food
                </div>
            )}

            {source === 'demo' && !loading && (
                <div className="demo-badge">
                    Đang hiển thị dữ liệu mẫu (chưa kết nối cơ sở dữ liệu)
                </div>
            )}

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-success"
                         role="status">
                        <span className="visually-hidden">Đang tải...</span>
                    </div>
                </div>
            ) : visible.length === 0 ? (
                <div className="empty-state">
                    <p className="empty-state__text mb-2">
                        Không tìm thấy sản phẩm
                    </p>

                    {keyword && (
                        <button type="button"
                                className="btn btn-outline-success"
                                onClick={() => updateParam({ q: null, page: null })}>
                            Xóa bộ lọc tìm kiếm
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="row">
                        {visible.map((product) => (
                            <ProductCard product={product}
                                         key={product.id} />
                        ))}
                    </div>

                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onChange={(nextPage) =>
                            updateParam({ page: nextPage === 1 ? null : nextPage })
                        }
                    />
                </>
            )}
        </div>
    );
}
