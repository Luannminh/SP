import React from 'react';

function buildPages(page, totalPages) {
    const pages = [];

    for (let index = 1; index <= totalPages; index += 1) {
        pages.push(index);
    }

    return pages;
}

/**
 * Phân trang: Trước / số trang / Sau. Ẩn khi chỉ có một trang.
 */
export default function Pagination({ page, totalPages, onChange }) {
    if (!totalPages || totalPages <= 1) {
        return null;
    }

    const pages = buildPages(page, totalPages);

    return (
        <nav aria-label="Phân trang sản phẩm" className="mt-2">
            <ul className="pagination justify-content-center mb-0">
                <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                    <button
                        type="button"
                        className="page-link"
                        onClick={() => onChange(page - 1)}
                        disabled={page <= 1}
                    >
                        Trước
                    </button>
                </li>

                {pages.map((pageNumber) => (
                    <li
                        key={pageNumber}
                        className={`page-item ${pageNumber === page ? 'active' : ''}`}
                    >
                        <button
                            type="button"
                            className="page-link"
                            onClick={() => onChange(pageNumber)}
                            aria-current={
                                pageNumber === page ? 'page' : undefined
                            }
                        >
                            {pageNumber}
                        </button>
                    </li>
                ))}

                <li
                    className={`page-item ${page >= totalPages ? 'disabled' : ''}`}
                >
                    <button
                        type="button"
                        className="page-link"
                        onClick={() => onChange(page + 1)}
                        disabled={page >= totalPages}
                    >
                        Sau
                    </button>
                </li>
            </ul>
        </nav>
    );
}
