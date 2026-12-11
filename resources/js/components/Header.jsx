import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Header() {
    const { count } = useCart();

    const navClass = ({ isActive }) =>
        `nav-link${isActive ? ' active fw-semibold' : ''}`;

    return (
        <header className="site-header sticky-top">
            <nav className="navbar navbar-expand-lg navbar-light bg-white">
                <div className="container">
                    <Link className="navbar-brand d-flex align-items-center gap-2 mb-0 fw-bold"
                          to="/">
                        <span className="brand-mark"
                              aria-hidden="true">DT</span>
                        <span className="brand-name">DT Food</span>
                    </Link>

                    <button className="navbar-toggler border-0 shadow-none"
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target="#mainNav"
                            aria-controls="mainNav"
                            aria-expanded="false"
                            aria-label="Mở menu">
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div className="collapse navbar-collapse"
                         id="mainNav">
                        <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
                            <li className="nav-item">
                                <NavLink to="/"
                                         end
                                         className={navClass}>
                                    Trang chủ
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink to="/san-pham"
                                         className={navClass}>
                                    Sản phẩm
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink to="/gio-hang"
                                         className={({ isActive }) =>
                                             `nav-link d-inline-flex align-items-center gap-2${isActive ? ' active fw-semibold' : ''}`
                                         }>
                                    Giỏ hàng

                                    {count > 0 && (
                                        <span className="cart-badge"
                                              aria-label={`${count} sản phẩm trong giỏ`}>
                                            {count}
                                        </span>
                                    )}
                                </NavLink>
                            </li>
                        </ul>
                    </div>
                </div>
            </nav>
        </header>
    );
}
