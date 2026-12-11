import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
    return (
        <footer className="site-footer mt-5">
            <div className="container py-4">
                <div className="row g-4">
                    <div className="col-12 col-md-5">
                        <div className="d-flex align-items-center gap-2 mb-2">
                            <span className="brand-mark"
                                  aria-hidden="true">DT</span>
                            <span className="fw-bold text-white">DT Food</span>
                        </div>

                        <p className="footer-text mb-0">
                            Tổ yến, yến trứng, rong nho và thực phẩm sức khoẻ
                            – quà tặng lành mạnh cho cả gia đình.
                        </p>
                    </div>

                    <div className="col-6 col-md-3">
                        <h2 className="footer-heading">Liên kết nhanh</h2>

                        <ul className="list-unstyled footer-links mb-0">
                            <li>
                                <Link to="/">Trang chủ</Link>
                            </li>
                            <li>
                                <Link to="/san-pham">Tất cả sản phẩm</Link>
                            </li>
                            <li>
                                <Link to="/gio-hang">Giỏ hàng</Link>
                            </li>
                        </ul>
                    </div>

                    <div className="col-6 col-md-4">
                        <h2 className="footer-heading">Cam kết</h2>

                        <ul className="list-unstyled footer-text mb-0">
                            <li>100% nguyên liệu tự nhiên</li>
                            <li>Giao hàng toàn quốc</li>
                            <li>Thanh toán COD khi nhận hàng</li>
                        </ul>
                    </div>
                </div>

                <div className="footer-bottom mt-4 pt-3">
                    © {new Date().getFullYear()} DT Food. Tất cả quyền được bảo lưu.
                </div>
            </div>
        </footer>
    );
}
