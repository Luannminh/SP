import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AddressFields, { addressLabel, Field, newAddress } from '../components/storefront/AddressFields';
import Icon from '../components/Icon';
import { requestMessage, shop } from '../services/shop';
import { formatPrice, productUrl } from '../storefront/catalog';

export { Field };

export function ShopHeading({ title, children = null }) {
    return <header className="dt-shop-heading"><h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

export function ErrorMessage({ message }) {
    return message && <p className="dt-shop-error" role="alert">{message}</p>;
}

export function CartPage({ cart, cartError, changeCart }) {
    const [selection, setSelection] = useState({});
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const items = cart?.items ?? [];
    const selected = items.filter(item => item.quantity <= item.stock && (selection[item.key] ?? true));
    const selectedKeys = new Set(selected.map(item => item.key));
    const total = selected.reduce((sum, item) => sum + item.subtotal, 0);
    const query = new URLSearchParams(selected.map(item => ['muc', item.key]));

    async function update(item, quantity) {
        setPending(true);
        setError('');
        try {
            await changeCart(quantity ? 'patch' : 'delete', item.variant_id, quantity, item.unit);
        } catch (error) {
            setError(requestMessage(error));
        } finally {
            setPending(false);
        }
    }

    // Shared by the desktop table and the mobile card list (only one is
    // visible at a time, toggled by CSS), so both stay in sync.
    function productInfo(item) {
        return <>
            <input type="checkbox" aria-label={`Chọn ${item.name} ${item.variant}`} checked={selectedKeys.has(item.key)} disabled={item.quantity > item.stock || pending}
                onChange={event => setSelection(current => ({ ...current, [item.key]: event.target.checked }))} />
            {item.image_url && <img src={item.image_url} alt="" />}
            <div>
                {item.slug ? <Link to={productUrl(item.slug)}><strong>{item.name}</strong></Link> : <strong>Sản phẩm không còn bán</strong>}
                <small>{item.variant} · {item.label}</small>
                {item.quantity > item.stock && <small className="dt-shop-error">Tồn kho hiện còn {item.stock}</small>}
            </div>
        </>;
    }

    function stepper(item) {
        return <div className="dt-stepper">
            <button type="button" disabled={pending || item.quantity <= 1 || item.stock === 0} aria-label={`Giảm số lượng ${item.variant}`} onClick={() => update(item, Math.min(item.stock, item.quantity - 1))}><Icon name="dash" /></button>
            <output>{item.quantity}</output>
            <button type="button" disabled={pending || item.quantity >= item.stock} aria-label={`Tăng số lượng ${item.variant}`} onClick={() => update(item, item.quantity + 1)}><Icon name="plus" /></button>
        </div>;
    }

    function removeButton(item) {
        return <button className="dt-outline-button" type="button" disabled={pending} aria-label={`Bỏ ${item.name} ${item.variant} khỏi giỏ hàng`} onClick={() => update(item, 0)}>Bỏ</button>;
    }

    return <main>
        <ShopHeading title="Giỏ hàng">Kiểm tra sản phẩm trước khi thanh toán</ShopHeading>
        <div className="dt-shell dt-shop-body">
            <ErrorMessage message={error || cartError} />
            {!cart && !cartError && <p role="status">Đang tải giỏ hàng…</p>}
            {cart && items.length === 0 && <p role="status">Giỏ hàng đang trống.</p>}
            {items.length > 0 && <>
                <div className="dt-shop-card dt-shop-table">
                    <table>
                        <thead><tr><th scope="col">Sản phẩm</th><th scope="col">Đơn giá</th><th scope="col">Số lượng</th><th scope="col">Thành tiền</th><th scope="col"><span className="visually-hidden">Thao tác</span></th></tr></thead>
                        <tbody>{items.map(item => <tr key={item.key}>
                            <td><div className="dt-cart-product">{productInfo(item)}</div></td>
                            <td>{formatPrice(item.price)}</td>
                            <td>{stepper(item)}</td>
                            <td><strong className="dt-money">{formatPrice(item.subtotal)}</strong></td>
                            <td>{removeButton(item)}</td>
                        </tr>)}</tbody>
                    </table>
                </div>
                <ul className="dt-cart-list">
                    {items.map(item => <li className="dt-shop-card dt-cart-item" key={item.key}>
                        <div className="dt-cart-item__main">{productInfo(item)}</div>
                        <div className="dt-cart-item__foot">
                            {stepper(item)}
                            <div className="dt-cart-item__amount">
                                <small>Đơn giá: {formatPrice(item.price)}</small>
                                <strong className="dt-money">{formatPrice(item.subtotal)}</strong>
                            </div>
                            {removeButton(item)}
                        </div>
                    </li>)}
                </ul>
                <div className="dt-shop-card dt-cart-total">
                    <p>Tổng cộng <strong className="dt-money">{formatPrice(total)}</strong></p>
                    {selected.length > 0
                        ? <Link className="dt-button" to={`/dat-hang?${query}`}>Tiến hành thanh toán <Icon name="arrowRight" /></Link>
                        : <button className="dt-button" disabled type="button">Tiến hành thanh toán</button>}
                </div>
            </>}
            <Link className="dt-outline-button gap-2" to="/san-pham"><Icon name="arrowLeft" /> Tiếp tục mua sắm</Link>
        </div>
    </main>;
}

function VoucherInput({ label, code, onApply, busy, hint, error, saved }) {
    const [draft, setDraft] = useState('');
    const value = draft.trim().toUpperCase();
    return <form className="dt-voucher-input" onSubmit={event => {
        event.preventDefault();
        if (!busy && !hint && value && value !== code) {
            setDraft(value);
            onApply(value);
        }
    }}>
        <Field label={label} maxLength={50} disabled={busy || !!hint} value={draft} onChange={event => setDraft(event.target.value)} />
        {value && value !== code
            ? <button className="dt-text-button" disabled={busy || !!hint}>Áp dụng</button>
            : code ? <button className="dt-text-button" type="button" disabled={busy} onClick={() => {
                setDraft('');
                onApply(null);
            }}>Bỏ mã</button>
                : <button className="dt-text-button" disabled>Áp dụng</button>}
        {saved.length > 0 && <label className="dt-shop-field dt-saved-voucher">
            <span className="visually-hidden">Chọn {label.toLowerCase()} đã lưu</span>
            <select disabled={busy || !!hint} value={saved.some(item => item.ma === code) ? code : ''} onChange={event => {
                setDraft(event.target.value);
                onApply(event.target.value || null);
            }}>
                <option value="">Chọn voucher đã lưu</option>
                {saved.map(item => <option key={item.id} value={item.ma}>{item.ma} · {item.ten}</option>)}
            </select>
        </label>}
        {hint && <small className="dt-address-note">{hint}</small>}
        <ErrorMessage message={error} />
    </form>;
}

export function CheckoutPage({ customer, refreshCart }) {
    const navigate = useNavigate();
    const { search } = useLocation();
    const keys = useMemo(() => new URLSearchParams(search).getAll('muc'), [search]);
    const [quote, setQuote] = useState(null);
    const [addresses, setAddresses] = useState([]);
    const [savedVouchers, setSavedVouchers] = useState([]);
    const [walletError, setWalletError] = useState(false);
    const [address, setAddress] = useState(() => newAddress(customer));
    const [email, setEmail] = useState(customer?.email ?? '');
    const [saveAddress, setSaveAddress] = useState(false);
    const [makeDefault, setMakeDefault] = useState(false);
    const [shipping, setShipping] = useState('standard');
    const [payment, setPayment] = useState('COD');
    const [codes, setCodes] = useState({ ma_khuyen_mai: null, ma_khuyen_mai_van_chuyen: null });
    const [voucherErrors, setVoucherErrors] = useState({});
    const [code, setCode] = useState(null);
    const [otp, setOtp] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [rateError, setRateError] = useState('');
    const [revision, setRevision] = useState(0);
    const requestId = useRef(null);
    const requestKey = 'dt-checkout-' + (customer?.id ?? 'guest') + search;

    useEffect(() => {
        setSavedVouchers([]);
        setWalletError(false);
        if (!customer) return;
        const controller = new AbortController();
        shop('voucher', { signal: controller.signal }).then(rows => {
            if (!controller.signal.aborted) setSavedVouchers(rows.filter(item => item.saved && !item.unavailable));
        }).catch(() => { if (!controller.signal.aborted) setWalletError(true); });
        return () => controller.abort();
    }, [customer?.id]);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        async function init() {
            if (!keys.length) return;
            requestId.current = sessionStorage.getItem(requestKey);
            if (requestId.current) {
                try {
                    const { code, method } = await shop('dat-hang/tra-cuu', {
                        method: 'post', data: { request_id: requestId.current }, signal,
                    });
                    if (signal.aborted) return;
                    sessionStorage.removeItem(requestKey);
                    navigate((method === 'PAYOS' ? '/thanh-toan/' : '/don-hang/') + code, { replace: true });
                    return;
                } catch (error) {
                    if (error.response?.status !== 404) throw error;
                }
            }
            const summary = await shop('dat-hang/bao-gia', { method: 'post', data: { items: keys }, signal });
            if (signal.aborted) return;
            setQuote(summary);
            if (customer) {
                const { addresses } = await shop('tai-khoan', { signal });
                if (signal.aborted) return;
                setAddresses(addresses);
                const preferred = addresses.find(item => item.la_mac_dinh);
                if (preferred) setAddress(preferred);
            }
        }
        init().catch(error => {
            if (!signal.aborted) setError(requestMessage(error));
        }).finally(() => {
            if (!signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [keys, customer?.id, requestKey, navigate]);

    const ghn = quote?.ghn;
    const { dia_chi, tinh_thanh, phuong_xa, ghn_province_id, ghn_ward_id } = address;
    const destination = useMemo(() => {
        if (!dia_chi.trim()) return null;
        if (ghn) {
            if (!ghn_province_id || !ghn_ward_id) return null;
            return { address: dia_chi.trim(), province_id: ghn_province_id, ward_id: ghn_ward_id };
        }
        if (!tinh_thanh?.trim() || !phuong_xa?.trim()) return null;
        return { address: dia_chi.trim(), tinh_thanh, phuong_xa };
    }, [ghn, dia_chi, tinh_thanh, phuong_xa, ghn_province_id, ghn_ward_id]);

    // Only GHN rates depend on the address. A price change can refresh either mode.
    const rateAddress = ghn ? destination : null;
    const current = (quote?.revision ?? 0) === revision;
    const priced = current && (!ghn || (rateAddress && quote.destination === rateAddress));
    const fee = priced ? quote?.shipping[shipping] : null;
    const shippingDiscount = priced ? quote?.shipping_discounts?.[shipping] ?? 0 : 0;
    const needsRate = !current || (!priced && !!rateAddress);
    const shippingHint = ghn && !rateAddress ? 'Nhập đủ địa chỉ để áp dụng mã vận chuyển.'
        : fee === 0 && !shippingDiscount ? 'Đơn hàng đã được miễn phí vận chuyển.' : '';

    function applyVoucher(key, value) {
        setCodes(previous => ({ ...previous, [key]: value }));
        setRevision(previous => previous + 1);
        setError('');
    }

    useEffect(() => {
        setRateError('');
        setVoucherErrors({});
        if (loading || !needsRate) return;
        const controller = new AbortController();
        const { signal } = controller;
        const timer = setTimeout(async () => {
            try {
                const data = await shop('dat-hang/bao-gia', { method: 'post', data: {
                    items: keys, ...rateAddress, ...codes,
                    ma_khuyen_mai_van_chuyen: ghn && !rateAddress ? null : codes.ma_khuyen_mai_van_chuyen,
                }, signal });
                if (signal.aborted) return;
                setQuote({ ...data, destination: rateAddress, revision });
                setShipping(current => current in data.shipping ? current : 'standard');
            } catch (error) {
                if (signal.aborted) return;
                const errors = error.response?.data?.errors;
                if (errors?.ma_khuyen_mai || errors?.ma_khuyen_mai_van_chuyen) setVoucherErrors(errors);
                else setRateError(requestMessage(error));
            }
        }, 500);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [loading, needsRate, rateAddress, keys, revision, codes, ghn]);

    function changeAddress(next) {
        if (next.so_dien_thoai !== address.so_dien_thoai) {
            setCode(null);
            setOtp('');
        }
        setAddress(next);
        setError('');
    }

    function selectAddress(id) {
        changeAddress(addresses.find(item => String(item.id) === id) ?? newAddress(customer));
        setSaveAddress(false);
        setMakeDefault(false);
    }

    async function submit(event) {
        event.preventDefault();
        if (!canSubmit) return;
        setBusy(true);
        setError('');
        const data = { items: keys, ...destination, name: address.ten_nguoi_nhan, phone: address.so_dien_thoai, email, ...codes };
        try {
            if (!customer && !code) {
                setCode(await shop('dat-hang/otp', { method: 'post', data }));
                return;
            }
            requestId.current ??= crypto.randomUUID();
            sessionStorage.setItem(requestKey, requestId.current);
            const { order, payment: result } = await shop('dat-hang', { method: 'post', timeout: 45000, data: {
                ...data, otp, shipping, payment, request_id: requestId.current,
                expected_total: quote.discounted_subtotal + fee,
                ...(canSave && saveAddress && { save_address: true, make_default: makeDefault }),
            } });
            if (result) {
                const path = '/thanh-toan/' + order.ma_don_hang;
                if (result.checkoutUrl) {
                    window.history.replaceState(null, '', path);
                    window.location.assign(result.checkoutUrl);
                } else {
                    navigate(path, { replace: true });
                    refreshCart().catch(() => {});
                }
                sessionStorage.removeItem(requestKey);
                return;
            }
            sessionStorage.removeItem(requestKey);
            await refreshCart().catch(() => {});
            navigate(`/dat-hang/thanh-cong/${order.ma_don_hang}`, { replace: true });
        } catch (error) {
            setError(error.response ? requestMessage(error) : 'Mất kết nối. Hãy tải lại trang để kiểm tra đơn vừa gửi.');
            const errors = error.response?.data?.errors;
            if (errors?.expected_total || errors?.ma_khuyen_mai || errors?.ma_khuyen_mai_van_chuyen) setRevision(value => value + 1);
        } finally {
            setBusy(false);
        }
    }

    const selected = addresses.find(item => item.id === address.id);
    const legacy = selected && (ghn ? !selected.ghn_ward_id : !selected.tinh_thanh || !selected.phuong_xa);
    const canSave = customer && (!selected || Object.keys(selected).some(key => address[key] !== selected[key]));
    const online = quote?.payos && fee != null && quote.discounted_subtotal + fee > 0;
    const canSubmit = destination && fee != null && !busy && (payment === 'COD' || online);
    const calculating = needsRate && !rateError && !Object.keys(voucherErrors).length;

    return <main>
        <ShopHeading title="Đặt hàng" />
        <div className="dt-shell dt-shop-body">
            {loading && <p role="status">Đang tải đơn hàng…</p>}
            {!loading && !quote && <>
                <ErrorMessage message={error} />
                <Link className="dt-outline-button" to="/gio-hang">Quay lại giỏ hàng</Link>
            </>}
            {!loading && quote && <div className="dt-checkout-grid">
                <form className="dt-shop-card dt-shop-form" onSubmit={submit}>
                    {!customer && <p>
                        Đã có tài khoản? <Link className="dt-text-button" to={`/dang-nhap?${new URLSearchParams({ next: `/dat-hang${search}` })}`}>Đăng nhập</Link>
                    </p>}
                    <h2>Thông tin giao hàng</h2>
                    {addresses.length > 0 && <label className="dt-shop-field">Địa chỉ đã lưu
                        <select disabled={busy} value={address.id ?? ''} onChange={event => selectAddress(event.target.value)}>
                            <option value="">Nhập địa chỉ mới</option>
                            {addresses.map(item => <option key={item.id} value={item.id}>
                                {item.la_mac_dinh ? 'Mặc định · ' : ''}{item.ten_nguoi_nhan} · {addressLabel(item)}
                            </option>)}
                        </select>
                    </label>}
                    {legacy && <p className="dt-address-note">Vui lòng bổ sung khu vực và chỉ giữ số nhà, tên đường hoặc thôn/ấp trong ô địa chỉ chi tiết.</p>}
                    <AddressFields value={address} onChange={changeAddress} ghn={ghn} disabled={busy} />
                    <Field label="Email" type="email" autoComplete="email" disabled={busy} value={email} onChange={event => setEmail(event.target.value)} />
                    {canSave && <>
                        <label className="dt-shop-option"><input type="checkbox" disabled={busy} checked={saveAddress}
                            onChange={event => setSaveAddress(event.target.checked)} /> Lưu thành địa chỉ mới sau khi đặt hàng</label>
                        {saveAddress && <label className="dt-shop-option"><input type="checkbox" disabled={busy} checked={makeDefault}
                            onChange={event => setMakeDefault(event.target.checked)} /> Đặt làm địa chỉ mặc định</label>}
                    </>}
                    <fieldset disabled={busy}><legend>Giao hàng</legend>
                        {calculating && <p role="status">Đang cập nhật báo giá…</p>}
                        {rateError && <>
                            <ErrorMessage message={rateError} />
                            <button type="button" className="dt-text-button" onClick={() => setRevision(value => value + 1)}>Tính phí lại</button>
                        </>}
                        {!priced && !destination && <p className="dt-address-note">Nhập đủ địa chỉ để xem phí giao hàng.</p>}
                        {priced && Object.entries(quote.shipping).map(([key, fee]) => <label className="dt-shop-option" key={key}>
                            <input type="radio" name="shipping" checked={shipping === key} onChange={() => setShipping(key)} /> {ghn ? 'Giao Hàng Nhanh (GHN)' : key === 'standard' ? 'Tiêu chuẩn' : 'Siêu nhanh'} · {fee ? formatPrice(fee) : 'Miễn phí'}
                        </label>)}
                    </fieldset>
                    <fieldset disabled={busy}><legend>Thanh toán</legend>
                        <label className="dt-shop-option"><input type="radio" name="payment" checked={payment === 'COD'} onChange={() => setPayment('COD')} /> Thanh toán khi nhận hàng (COD)</label>
                        <label className="dt-shop-option"><input type="radio" name="payment" disabled={!quote.payos} checked={payment === 'PAYOS'} onChange={() => setPayment('PAYOS')} /> Chuyển khoản QR qua payOS</label>
                        {!quote.payos && <p className="dt-address-note">payOS tạm thời chưa khả dụng.</p>}
                        {payment === 'PAYOS' && <p className="dt-address-note" role="status">{fee != null && !online
                            ? 'Đơn 0 đồng, vui lòng chọn COD.'
                            : 'Sau khi đặt đơn, bạn sẽ chuyển đến payOS để quét mã QR. Liên kết có hiệu lực 15 phút.'}</p>}
                    </fieldset>
                    {code && !customer && <div>
                        {code.demo_code && <p className="dt-otp" role="status">Mã OTP thử nghiệm: <strong>{code.demo_code}</strong></p>}
                        <Field label="Mã OTP *" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" value={otp} onChange={event => setOtp(event.target.value)} />
                        <button className="dt-text-button" type="button" onClick={() => { setCode(null); setOtp(''); }}>Yêu cầu mã mới</button>
                    </div>}
                    <ErrorMessage message={error} />
                    <button className="dt-button" type="submit" disabled={!canSubmit}>{busy ? 'Đang xử lý…' : !customer && !code ? 'Nhận mã OTP' : payment === 'PAYOS' ? 'Đặt đơn và thanh toán' : 'Xác nhận đặt đơn'}</button>
                </form>
                <aside className="dt-shop-card dt-shop-form">
                    <h2>Đơn hàng của bạn</h2>
                    {walletError && <p className="dt-address-note">Không tải được voucher đã lưu. Bạn vẫn có thể nhập mã bên dưới.</p>}
                    <VoucherInput label="Mã giảm tiền hàng" code={codes.ma_khuyen_mai} busy={busy}
                        saved={savedVouchers.filter(item => item.pham_vi_ap_dung === 'ORDER')}
                        onApply={value => applyVoucher('ma_khuyen_mai', value)} error={voucherErrors.ma_khuyen_mai?.[0]} />
                    <VoucherInput label="Mã giảm phí vận chuyển" code={codes.ma_khuyen_mai_van_chuyen} busy={busy} hint={shippingHint}
                        saved={savedVouchers.filter(item => item.pham_vi_ap_dung === 'SHIPPING')}
                        onApply={value => applyVoucher('ma_khuyen_mai_van_chuyen', value)} error={voucherErrors.ma_khuyen_mai_van_chuyen?.[0]} />
                    {quote.items.map(item => <p className="dt-order-line" key={item.key}><span>{item.name} · {item.variant} × {item.quantity}</span><strong>{formatPrice(item.subtotal)}</strong></p>)}
                    {current && quote.tien_giam_gia > 0 && <p className="dt-order-line"><span>Giảm tiền hàng · {quote.ma_khuyen_mai}</span><strong>−{formatPrice(quote.tien_giam_gia)}</strong></p>}
                    <p className="dt-order-line"><span>Phí vận chuyển</span><strong>{fee == null ? (calculating ? 'Đang tính…' : 'Chưa xác định') : fee + shippingDiscount ? formatPrice(fee + shippingDiscount) : 'Miễn phí'}</strong></p>
                    {shippingDiscount > 0 && <p className="dt-order-line"><span>Giảm phí vận chuyển · {quote.ma_khuyen_mai_van_chuyen}</span><strong>−{formatPrice(shippingDiscount)}</strong></p>}
                    <p className="dt-order-line" aria-live="polite"><strong>{fee == null ? 'Tạm tính' : 'Tổng cộng'}</strong>
                        <strong className="dt-money">{current ? formatPrice(quote.discounted_subtotal + (fee ?? 0)) : '—'}</strong></p>
                </aside>
            </div>}
        </div>
    </main>;
}
