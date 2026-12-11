import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
    return (
        <div className="container py-5 text-center">
            <h1 className="page-title">404 – Không tìm thấy trang</h1>

            <p className="section-subtitle">
                Trang bạn tìm không tồn tại.
            </p>

            <Link to="/"
                  className="btn btn-success mt-2">
                Về trang chủ
            </Link>
        </div>
    );
}
