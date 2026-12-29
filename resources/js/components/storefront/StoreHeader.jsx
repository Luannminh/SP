import { useEffect, useRef } from 'react';
import { Dropdown } from 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import publishHeight from '../publishHeight';
import StoreBrand from './StoreBrand';
import { catalogUrl } from '../../storefront/catalog';

const headerRef = publishHeight('--dt-header-height');
// Switching category keeps the same path, so go back to the top explicitly.
function scrollToTop(event) {
    // Leave this page alone when the link opens in a new tab or window.
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) window.scrollTo(0, 0);
}

export default function StoreHeader({ cartCount, categories, category, isCatalog, isHome, isLookup, onHome, onAccount, hasBanners }) {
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
        <header className="dt-header" ref={headerRef}>
            <div className="dt-shell dt-header__inner">
                <StoreBrand onHome={onHome} />
                <nav className="dt-nav" aria-label="Điều hướng chính">
                    <a href="/" className="dt-nav__home" aria-current={isHome ? 'page' : undefined} onClick={onHome}>Trang chủ</a>
                    <div
                        className="dropdown dt-nav__categories"
                        onPointerEnter={event => {
                            if (event.pointerType === 'mouse') Dropdown.getOrCreateInstance(categoryToggle.current).show();
                        }}
                        onPointerLeave={event => {
                            if (event.pointerType === 'mouse') Dropdown.getInstance(categoryToggle.current)?.hide();
                        }}
                    >
                        <button
                            ref={categoryToggle}
                            className="dropdown-toggle"
                            type="button"
                            data-bs-toggle="dropdown"
                            data-bs-offset="0,0"
                            aria-expanded="false"
                            aria-controls="dt-nav-categories"
                        >
                            Danh mục
                        </button>
                        <ul id="dt-nav-categories" className="dropdown-menu">
                            <li><Link className="dropdown-item" to={catalogUrl()} onClick={scrollToTop} aria-current={isCatalog && !category ? 'page' : undefined}>Tất cả sản phẩm</Link></li>
                            {categories.map(item => (
                                <li key={item.slug}>
                                    <Link className="dropdown-item" to={catalogUrl(item.slug)} onClick={scrollToTop} aria-current={isCatalog && category === item.slug ? 'page' : undefined}>{item.name}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    {hasBanners && <a href={isHome ? '#khuyen-mai' : '/#khuyen-mai'}>Khuyến mãi</a>}
                    <Link className="dt-nav__lookup" to="/tra-cuu-don" onClick={scrollToTop} aria-current={isLookup ? 'page' : undefined}>Tra cứu đơn</Link>
                    <a href="#lien-he">Liên hệ</a>
                </nav>
                <div className="dt-header__actions">
                    <Link className="dt-header__lookup" to="/tra-cuu-don" onClick={scrollToTop} aria-label="Tra cứu đơn hàng" aria-current={isLookup ? 'page' : undefined}>
                        <Icon name="boxSeam" />
                    </Link>
                    <button type="button" aria-label="Tài khoản" onClick={onAccount}>
                        <Icon name="person" />
                    </button>
                    <Link className="dt-header__cart" to="/gio-hang" aria-label={`Giỏ hàng (${cartCount})`}>
                        <Icon name="cart" />
                        {cartCount > 0 && <span className="dt-header__count" aria-hidden="true">{cartCount}</span>}
                    </Link>
                </div>
            </div>
        </header>
    );
}
