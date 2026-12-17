import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import HomePage from './HomePage';
import ProductDetailPage from './ProductDetailPage';
import ProductsPage from './ProductsPage';
import { CartPage, CheckoutPage } from './ShoppingPages';
import { CustomerAccount, CustomerLogin, OrderPage } from './CustomerPages';
import StoreFooter from '../components/storefront/StoreFooter';
import StoreHeader from '../components/storefront/StoreHeader';
import { getProduct, listProducts } from '../services/products';
import { requestMessage, shop } from '../services/shop';
import { catalogUrl, productCategories, productUrl } from '../storefront/catalog';
import '../../css/storefront.css';
import '../../css/shopping.css';

export default function Storefront() {
    const navigate = useNavigate();
    const { pathname, search } = useLocation();
    const isCatalog = pathname === '/san-pham' || pathname === '/san-pham/';
    const detailRoute = useMatch('/san-pham/:slug');
    const orderRoute = useMatch('/don-hang/:code');
    const successRoute = useMatch('/dat-hang/thanh-cong/:code');
    const screen = pathname.replace(/\/$/, '') || '/';
    const [catalog, setCatalog] = useState({ products: [], status: 'loading' });
    const [cart, setCart] = useState(null);
    const [cartError, setCartError] = useState('');
    const { products, status } = catalog;
    const categories = productCategories(products);
    const product = detailRoute && products.find(item => item.slug === detailRoute.params.slug);
    const params = new URLSearchParams(search);
    const category = params.get('category') ?? '';
    const query = params.get('q') ?? '';
    const [panel, setPanel] = useState('');
    const dialog = useRef(null);
    const cartPopup = useRef(null);
    const popupTimer = useRef(null);

    useEffect(() => {
        const controller = new AbortController();

        listProducts(controller.signal)
            .then(products => {
                if (!controller.signal.aborted) setCatalog({ products, status: 'ready' });
            })
            .catch(() => {
                if (!controller.signal.aborted) setCatalog({ products: [], status: 'error' });
            });

        return () => controller.abort();
    }, []);

    useLayoutEffect(() => {
        window.scrollTo(0, 0);
        return closeCartPopup;
    }, [pathname]);

    useEffect(() => {
        const controller = new AbortController();
        shop('gio-hang', { signal: controller.signal }).then(setCart).catch(error => {
            if (!controller.signal.aborted) setCartError(requestMessage(error));
        });
        return () => controller.abort();
    }, []);

    async function refreshCart() {
        setCart(await shop('gio-hang'));
        setCartError('');
    }

    async function changeCart(method, variantId, quantity, unit = 'LE') {
        const data = { variant_id: variantId, unit };
        if (method !== 'delete') data.quantity = quantity;
        setCart(await shop('gio-hang', { method, data }));
        setCartError('');
    }

    async function orderVariant(variantId, quantity, buyNow) {
        await changeCart('post', variantId, quantity);
        if (buyNow) {
            navigate(`/dat-hang?${new URLSearchParams({ muc: `${variantId}:LE` })}`);
        } else if (cartPopup.current) {
            window.clearTimeout(popupTimer.current);
            cartPopup.current.showPopover();
            popupTimer.current = window.setTimeout(closeCartPopup, 2000);
        }
    }

    function closeCartPopup() {
        window.clearTimeout(popupTimer.current);
        if (cartPopup.current?.matches(':popover-open')) cartPopup.current.hidePopover();
    }

    async function orderProduct(product, buyNow) {
        const { variants } = await getProduct(product.id);
        if (variants.length === 1) await orderVariant(variants[0].id, 1, buyNow);
        else navigate(productUrl(product.slug));
    }

    function goHome(event) {
        event?.preventDefault();
        navigate('/');
    }

    function openCatalog(nextCategory = '', nextQuery = '') {
        navigate(catalogUrl(nextCategory, nextQuery));
    }

    function openInfo(title) {
        setPanel(title);
        dialog.current.showModal();
    }

    return (
        <div className="dt-store" id="trang-chu">
            <StoreHeader
                cartCount={cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0}
                onHome={goHome}
                categories={categories}
                isCatalog={isCatalog || Boolean(detailRoute)}
                isHome={screen === '/'}
                category={product?.category?.slug ?? category}
                onAccount={() => navigate(cart?.customer ? '/tai-khoan' : '/dang-nhap')}
            />

            {detailRoute && <ProductDetailPage key={detailRoute.params.slug} productId={product?.id} catalogStatus={status} onOrder={orderVariant} />}
            {isCatalog && (
                <ProductsPage
                    key={search}
                    products={products}
                    status={status}
                    categories={categories}
                    category={category}
                    query={query}
                    onSearch={openCatalog}
                    onProductAction={orderProduct}
                />
            )}
            {screen === '/' && (
                <HomePage products={products} categories={categories} status={status} onShop={openCatalog} onProductAction={orderProduct} />
            )}
            {screen === '/gio-hang' && <CartPage cart={cart} cartError={cartError} changeCart={changeCart} />}
            {screen === '/dat-hang' && <CheckoutPage key={search} customer={cart?.customer} refreshCart={refreshCart} />}
            {screen === '/dang-nhap' && <CustomerLogin refreshCart={refreshCart} />}
            {screen === '/tai-khoan' && <CustomerAccount refreshCart={refreshCart} />}
            {orderRoute && <OrderPage key={orderRoute.params.code} code={orderRoute.params.code} />}
            {successRoute && <OrderPage key={successRoute.params.code} code={successRoute.params.code} success />}
            <StoreFooter onHome={goHome} onShop={() => openCatalog()} onInfo={openInfo} />

            {(screen === '/' || isCatalog || detailRoute) && (
                <div className="dt-dialog dt-cart-dialog" ref={cartPopup} popover="auto" role="dialog" aria-labelledby="dt-cart-dialog-title">
                    <button className="dt-dialog__close" type="button" aria-label="Đóng" onClick={closeCartPopup}><Icon name="x" /></button>
                    <span className="dt-cart-dialog__icon"><Icon name="cartCheckFill" /></span>
                    <h2 id="dt-cart-dialog-title">Đã thêm vào giỏ hàng</h2>
                    <Link className="dt-button dt-detail__cart" to="/gio-hang">Xem giỏ hàng</Link>
                </div>
            )}

            <dialog className="dt-dialog" ref={dialog} aria-labelledby="dt-dialog-title">
                <div className="dt-dialog__heading">
                    <h2 id="dt-dialog-title">{panel}</h2>
                    <form method="dialog">
                        <button className="dt-dialog__close" type="submit" aria-label="Đóng"><Icon name="x" /></button>
                    </form>
                </div>
                <p>{panel === 'Giới thiệu' ? 'DTNEST giới thiệu các dòng yến chưng sẵn và hộp quà yến.' : 'Nội dung đang được cập nhật.'}</p>
            </dialog>
        </div>
    );
}
