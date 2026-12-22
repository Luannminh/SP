import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import HomePage from './HomePage';
import ProductDetailPage from './ProductDetailPage';
import ProductsPage from './ProductsPage';
import { CartPage, CheckoutPage } from './ShoppingPages';
import { CustomerAccount, CustomerLogin, OrderPage } from './CustomerPages';
import OrderLookupPage from './OrderLookupPage';
import StoreFooter from '../components/storefront/StoreFooter';
import StoreHeader from '../components/storefront/StoreHeader';
import { getProduct, listProducts } from '../services/products';
import { requestMessage, shop } from '../services/shop';
import { catalogUrl, formatPrice, productCategories, productUrl } from '../storefront/catalog';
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

    useEffect(() => {
        function closeOnPageScroll(event) {
            if (!cartPopup.current?.matches(':popover-open')) return;
            if (cartPopup.current.contains(event.target)) return;
            closeCartPopup();
        }
        window.addEventListener('scroll', closeOnPageScroll, true);
        return () => window.removeEventListener('scroll', closeOnPageScroll, true);
    }, []);

    async function refreshCart() {
        setCart(await shop('gio-hang'));
        setCartError('');
    }

    async function removeCartItem(item) {
        try {
            await changeCart('delete', item.variant_id, 0, item.unit);
        } catch (error) {
            setCartError(requestMessage(error));
        }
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
            cartPopup.current.showPopover();
        }
    }

    function closeCartPopup() {
        if (cartPopup.current?.matches(':popover-open')) cartPopup.current.hidePopover();
    }

    async function orderProduct(product, buyNow, quantity = 1, variantId = null) {
        const { variants } = await getProduct(product.id);
        const variant = variants.find(item => String(item.id) === String(variantId)) ?? variants[0];
        if (variant) await orderVariant(variant.id, quantity, buyNow);
        else navigate(productUrl(product.slug));
    }

    function goHome(event) {
        event?.preventDefault();
        navigate('/');
        // The path does not change on the home page, so scroll back up here.
        if (screen === '/') window.scrollTo(0, 0);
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
                isLookup={screen === '/tra-cuu-don'}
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
            {screen === '/tra-cuu-don' && <OrderLookupPage customer={cart?.customer} />}
            {orderRoute && <OrderPage key={orderRoute.params.code} code={orderRoute.params.code} customer={cart?.customer} />}
            {successRoute && <OrderPage key={successRoute.params.code} code={successRoute.params.code} success customer={cart?.customer} />}
            <StoreFooter onHome={goHome} onShop={() => openCatalog()} onInfo={openInfo} />

            {(isCatalog || detailRoute || screen === '/') && (
                <div className="dt-dialog dt-cart-dialog" ref={cartPopup} popover="auto" role="dialog" aria-labelledby="dt-cart-dialog-title">
                    <button className="dt-dialog__close" type="button" aria-label="Đóng" onClick={closeCartPopup}><Icon name="x" /></button>
                    <h2 id="dt-cart-dialog-title">Giỏ hàng <span>({cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0})</span></h2>
                    {cartError && <p className="dt-shop-error" role="alert">{cartError}</p>}
                    {!cart?.items.length && <p className="dt-mini-cart__empty">Giỏ hàng đang trống.</p>}
                    {!!cart?.items.length && <div className="dt-mini-cart__items">{cart.items.map(item => <div className="dt-mini-cart__item" key={item.key}>
                        {item.image_url && (item.slug ? <Link to={productUrl(item.slug)} onClick={closeCartPopup}><img src={item.image_url} alt="" /></Link> : <img src={item.image_url} alt="" />)}
                        <div className="dt-mini-cart__item-info">
                            {item.slug ? <Link to={productUrl(item.slug)} onClick={closeCartPopup}>{item.name}</Link> : <strong>{item.name}</strong>}
                            <small>{item.variant} · {item.label}</small>
                            <small>Số lượng: {item.quantity}</small>
                            <button className="dt-mini-cart__remove" type="button" onClick={() => removeCartItem(item)}>Xóa sản phẩm</button>
                        </div>
                        <strong className="dt-mini-cart__price">{formatPrice(item.subtotal)}</strong>
                    </div>)}</div>}
                    {!!cart?.items.length && <>
                        <p className="dt-mini-cart__total"><span>Tạm tính</span><strong>{formatPrice(cart.items.reduce((sum, item) => sum + item.subtotal, 0))}</strong></p>
                        <Link className="dt-button dt-mini-cart__checkout" to={`/dat-hang?${new URLSearchParams(cart.items.map(item => ['muc', item.key]))}`} onClick={closeCartPopup}>Tiến hành thanh toán</Link>
                    </>}
                    <Link className="dt-mini-cart__view" to="/gio-hang" onClick={closeCartPopup}>Xem giỏ hàng</Link>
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
