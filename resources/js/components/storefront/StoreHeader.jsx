import { useEffect, useRef } from 'react';
import { Dropdown } from 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import StoreBrand from './StoreBrand';
import { catalogUrl } from '../../storefront/catalog';

export default function StoreHeader({ cartCount, categories, category, isCatalog, isHome, onHome, onAccount }) {
    const categoryToggle = useRef(null);

    useEffect(() => {
        const toggle = categoryToggle.current;
        return () => {
            const dropdown = Dropdown.getInstance(toggle);
            dropdown?.hide();
            dropdown?.dispose();
        };
    }, []);

    return (
        <header className={`dt-header${isHome ? ' dt-header--luxury' : ''}`}>
            <div className="dt-shell dt-header__inner">
                <StoreBrand onHome={onHome} />
                {isHome ? (
                    <nav className="dt-nav dt-nav--luxury" aria-label="Điều hướng chính">
                        <a href="#trang-chu" aria-current="page">Trang chủ</a>
                        <a href="#cau-chuyen">Về chúng tôi</a>
                        <a href="#san-pham">Sản phẩm</a>
                        <a href="#cam-nang">Cẩm nang Yến sào</a>
                        <a href="#qua-tang">Quà tặng Doanh nghiệp</a>
                        <a href="#lien-he">Liên hệ</a>
                    </nav>
                ) : (
                    <nav className="dt-nav" aria-label="Điều hướng chính">
                        <a href="/" className="dt-nav__home" onClick={onHome}>Trang chủ</a>
                        <div className="dropdown dt-nav__categories" onPointerEnter={event => {
                            if (event.pointerType === 'mouse') Dropdown.getOrCreateInstance(categoryToggle.current).show();
                        }} onPointerLeave={event => {
                            if (event.pointerType === 'mouse') Dropdown.getInstance(categoryToggle.current)?.hide();
                        }}>
                            <button ref={categoryToggle} className="dropdown-toggle" type="button" data-bs-toggle="dropdown" data-bs-offset="0,0" aria-expanded="false" aria-controls="dt-nav-categories">Danh mục</button>
                            <ul id="dt-nav-categories" className="dropdown-menu">
                                <li><Link className="dropdown-item" to={catalogUrl()} aria-current={isCatalog && !category ? 'page' : undefined}>Tất cả sản phẩm</Link></li>
                                {categories.map(item => <li key={item.slug}><Link className="dropdown-item" to={catalogUrl(item.slug)} aria-current={isCatalog && category === item.slug ? 'page' : undefined}>{item.name}</Link></li>)}
                            </ul>
                        </div>
                        <a href="/#cam-nang">Cẩm nang Yến sào</a>
                        <a href="/#qua-tang">Quà tặng</a>
                        <a href="/#lien-he">Liên hệ</a>
                    </nav>
                )}
                <div className={`dt-header__actions${isHome ? ' tg-header-actions' : ''}`}>
                    {isHome ? <Link className="tg-header-search" to={catalogUrl()} aria-label="Tìm kiếm sản phẩm"><Icon name="search" /></Link> : <button type="button" aria-label="Tài khoản" onClick={onAccount}><Icon name="person" /></button>}
                    <Link className="dt-header__cart" to="/gio-hang" aria-label={`Giỏ hàng (${cartCount})`}><Icon name="cart" />{cartCount > 0 && <span className="dt-header__count" aria-hidden="true">{cartCount}</span>}</Link>
                    {isHome && <button className="tg-header-consult" type="button" onClick={() => document.querySelector('#lien-he')?.scrollIntoView({ behavior: 'smooth' })}>Tư vấn ngay</button>}
                </div>
            </div>
        </header>
    );
}
