import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { requestMessage, shop } from '../services/shop';
import { formatPrice } from '../storefront/catalog';
import { formatDate, methodLabels, orderError, paymentLabels, statusLabels } from '../storefront/orders';
import { ErrorMessage, ShopHeading } from './ShoppingPages';
import AddressFields, { addressLabel, Field, newAddress } from '../components/storefront/AddressFields';
import CustomerVouchers from './CustomerVouchers';

export function CustomerLogin({ refreshCart }) {
    const navigate = useNavigate();
    const { search } = useLocation();
    const next = new URLSearchParams(search).get('next');
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [needsName, setNeedsName] = useState(false);
    const [challenge, setChallenge] = useState(null);
    const [otp, setOtp] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            if (!challenge) {
                setChallenge(await shop('dang-nhap/otp', { method: 'post', data: { phone } }));
            } else {
                await shop('dang-nhap', { method: 'post', data: { phone, name, otp } });
                await refreshCart().catch(() => {});
                navigate(next?.startsWith('/dat-hang?') || next?.startsWith('/tai-khoan?') ? next : '/tai-khoan', { replace: true });
            }
        } catch (error) {
            if (error.response?.data?.errors?.name) setNeedsName(true);
            setError(requestMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return <main>
        <ShopHeading title="Đăng nhập" />
        <div className="dt-shell dt-shop-body">
            <form className="dt-shop-card dt-shop-form dt-shop-narrow" onSubmit={submit}>
                <Field label="Số điện thoại" type="tel" autoComplete="tel" required pattern="0[0-9]{9}" value={phone}
                    onChange={event => { setPhone(event.target.value); setChallenge(null); setNeedsName(false); setOtp(''); }} />
                {challenge && <>
                    {challenge.demo_code && <p className="dt-otp" role="status">Mã OTP thử nghiệm: <strong>{challenge.demo_code}</strong></p>}
                    <Field label="Mã OTP" required inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" value={otp} onChange={event => setOtp(event.target.value)} />
                    {needsName && <Field label="Họ tên để tạo tài khoản" required autoComplete="name" value={name} onChange={event => setName(event.target.value)} />}
                </>}
                <ErrorMessage message={error} />
                <button type="submit" className="dt-button" disabled={busy}>{busy ? 'Đang xử lý…' : challenge ? 'Xác minh và đăng nhập' : 'Lấy mã OTP'}</button>
                {challenge && <button className="dt-text-button" type="button" onClick={() => { setChallenge(null); setOtp(''); }}>Yêu cầu mã mới</button>}
            </form>
            <p className="dt-lookup-account">Mua hàng không cần tài khoản? <Link to="/tra-cuu-don">Tra cứu đơn hàng</Link></p>
        </div>
    </main>;
}

const accountSections = {
    'tong-quan': 'Tổng quan', 'don-hang': 'Đơn hàng của tôi', voucher: 'Voucher của tôi',
    'dia-chi': 'Sổ địa chỉ', 'diem-thuong': 'Lịch sử điểm thưởng',
};
const orderTabs = { '': 'Tất cả', processing: 'Đang xử lý', shipping: 'Đang giao', delivered: 'Hoàn tất', cancelled: 'Đã hủy' };

function OrderRows({ rows }) {
    return rows.map(order => <p className="dt-order-line dt-account-order" key={order.id}>
        <Link to={`/don-hang/${order.ma_don_hang}`}>#{order.ma_don_hang}</Link>
        <span className="dt-account-order-state">{statusLabels[order.trang_thai]}</span>
        <strong>{formatPrice(order.tong_tien)}</strong>
    </p>);
}

export function CustomerAccount({ refreshCart }) {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const section = Object.hasOwn(accountSections, params.get('muc')) ? params.get('muc') : 'tong-quan';
    const query = section === 'don-hang' ? params.get('q') ?? '' : '';
    const status = section === 'don-hang' && Object.hasOwn(orderTabs, params.get('status')) ? params.get('status') : '';
    const page = section === 'don-hang' ? params.get('page') ?? 1 : 1;
    const [data, setData] = useState(null);
    const [profile, setProfile] = useState({ ho_ten: '', email: '' });
    const [address, setAddress] = useState(null);
    const [orders, setOrders] = useState(null);
    const [ordersError, setOrdersError] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);

    function login() {
        const next = section === 'tong-quan' ? '' : '?' + new URLSearchParams({ next: '/tai-khoan?muc=' + section });
        navigate('/dang-nhap' + next, { replace: true });
    }

    useEffect(() => {
        const controller = new AbortController();
        shop('tai-khoan', { signal: controller.signal })
            .then(data => {
                setData(data);
                setProfile({ ho_ten: data.customer.ho_ten, email: data.customer.email ?? '' });
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                if (error.response?.status === 401) login();
                else setError(requestMessage(error));
            });
        return () => controller.abort();
    }, [navigate]);

    useEffect(() => {
        if (!['tong-quan', 'don-hang'].includes(section)) return;
        const controller = new AbortController();
        setOrders(null);
        setOrdersError('');
        shop('don-hang', { signal: controller.signal, params: { page, q: query || undefined, status: status || undefined } })
            .then(setOrders).catch(error => {
                if (!controller.signal.aborted && error.response?.status !== 401) setOrdersError(requestMessage(error));
            });
        return () => controller.abort();
    }, [section, page, query, status]);

    async function act(path, method, payload, success) {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const result = await shop(path, { method, data: payload });
            if (path === 'dang-xuat') {
                await refreshCart().catch(() => {});
                navigate('/dang-nhap', { replace: true });
                return;
            }
            setData(result);
            setMessage(success);
            if (path.startsWith('dia-chi')) setAddress(null);
        } catch (error) {
            if (error.response?.status === 401) login();
            else setError(requestMessage(error));
        } finally {
            setBusy(false);
        }
    }

    function filterOrders(nextStatus, nextQuery, nextPage = 1) {
        const next = new URLSearchParams({ muc: 'don-hang' });
        if (nextStatus) next.set('status', nextStatus);
        if (nextQuery) next.set('q', nextQuery);
        if (nextPage > 1) next.set('page', nextPage);
        setParams(next);
    }

    return <main>
        <div className="dt-shell dt-shop-body">
            <nav className="dt-account-crumb" aria-label="Đường dẫn điều hướng"><Link to="/">Trang chủ</Link><span aria-hidden="true">/</span><span aria-current="page">{accountSections[section]}</span></nav>
            <ErrorMessage message={error} />
            {message && <p role="status">{message}</p>}
            {!data && !error && <p role="status">Đang tải thông tin…</p>}
            {data && <div className="dt-account-layout">
                <aside className="dt-shop-card dt-account-nav">
                    <div className="dt-account-identity"><span aria-hidden="true">{data.customer.ho_ten.trim().slice(0, 1).toUpperCase()}</span><div><strong>{data.customer.ho_ten}</strong><small>{data.customer.so_dien_thoai}</small></div></div>
                    <nav aria-label="Tài khoản">
                        {Object.entries(accountSections).map(([id, label]) => <Link key={id}
                            to={id === 'tong-quan' ? '/tai-khoan' : `/tai-khoan?muc=${id}`}
                            aria-current={section === id ? 'page' : undefined} onClick={() => { setMessage(''); setError(''); }}>{label}</Link>)}
                    </nav>
                    <button type="button" disabled={busy} onClick={() => act('dang-xuat', 'post')}>Đăng xuất</button>
                </aside>
                <div className="dt-account-content">
                    <h1>{accountSections[section]}</h1>
                    {section === 'tong-quan' && <>
                        <section className="dt-shop-card dt-shop-form">
                            <div className="dt-account-heading"><h2>Đơn hàng gần đây</h2><Link to="/tai-khoan?muc=don-hang">Xem tất cả</Link></div>
                            <ErrorMessage message={ordersError} />
                            {orders ? (orders.data.length > 0 ? <OrderRows rows={orders.data.slice(0, 3)} /> : <div className="dt-account-empty">
                                <p>Bạn chưa có đơn hàng nào.</p><Link className="dt-button" to="/san-pham">Khám phá sản phẩm</Link>
                            </div>) : !ordersError && <p role="status">Đang tải đơn hàng…</p>}
                        </section>
                    <form className="dt-shop-card dt-shop-form" onSubmit={event => { event.preventDefault(); act('tai-khoan', 'patch', profile, 'Đã lưu thông tin.'); }}>
                        <h2>Thông tin cá nhân</h2>
                        <Field label="Họ tên" required value={profile.ho_ten} onChange={event => setProfile({ ...profile, ho_ten: event.target.value })} />
                        <Field label="Số điện thoại đã xác minh" readOnly value={data.customer.so_dien_thoai ?? ''} />
                        <Field label="Email" type="email" value={profile.email} onChange={event => setProfile({ ...profile, email: event.target.value })} />
                        <button type="submit" className="dt-button" disabled={busy}>Lưu thông tin</button>
                    </form>
                    </>}
                    {section === 'voucher' && <CustomerVouchers onExpired={login} />}
                    {section === 'dia-chi' && <section className="dt-shop-card dt-shop-form">
                        {!address && <div className="dt-account-heading">
                            <h2>Địa chỉ giao hàng ({data.addresses.length})</h2>
                            <button type="button" className="dt-outline-button" disabled={busy} onClick={() => {
                                setError(''); setMessage('');
                                setAddress({ ...newAddress(data.customer), la_mac_dinh: !data.addresses.length });
                            }}><Icon name="plus" /> Thêm địa chỉ</button>
                        </div>}
                        {!address && data.addresses.map(item => <div className="dt-address-row" key={item.id}>
                            <strong>{item.ten_nguoi_nhan}</strong> · {item.so_dien_thoai}
                            {item.la_mac_dinh ? <small className="dt-address-default">Mặc định</small> : null}
                            <p>{addressLabel(item)}</p>
                            <button className="dt-text-button" type="button" disabled={busy} onClick={() => {
                                setError(''); setMessage(''); setAddress(item);
                            }}><Icon name="pencil" /> Sửa</button>
                            {!item.la_mac_dinh && <button className="dt-text-button" type="button" disabled={busy} onClick={() => {
                                const { id, ...payload } = item;
                                if (data.ghn ? !item.ghn_ward_id || !item.ghn_province_id : !item.tinh_thanh || !item.phuong_xa) {
                                    setError(''); setMessage('Hãy bổ sung khu vực và lưu địa chỉ để đặt làm mặc định.');
                                    setAddress({ ...item, la_mac_dinh: true });
                                } else act(`dia-chi/${id}`, 'patch', { ...payload, la_mac_dinh: true }, 'Đã đặt địa chỉ mặc định.');
                            }}>Đặt làm mặc định</button>}
                            <button className="dt-text-button" disabled={busy} type="button" onClick={() => {
                                if (window.confirm(`Xóa địa chỉ giao hàng “${addressLabel(item)}”?`)) act(`dia-chi/${item.id}`, 'delete', null, 'Đã xóa địa chỉ.');
                            }}>Xóa</button>
                        </div>)}
                        {!address && !data.addresses.length && <p className="dt-account-empty">Chưa có địa chỉ giao hàng.</p>}
                        {address && <form onSubmit={event => {
                            event.preventDefault();
                            const { id, ...payload } = address;
                            act(id ? `dia-chi/${id}` : 'dia-chi', id ? 'patch' : 'post', payload, 'Đã lưu địa chỉ.');
                        }}>
                            <h2>{address.id ? 'Sửa địa chỉ' : 'Thêm địa chỉ'}</h2>
                            <AddressFields value={address} onChange={setAddress} ghn={data.ghn} disabled={busy} />
                            <label className="dt-shop-option"><input type="checkbox" disabled={busy} checked={Boolean(address.la_mac_dinh)} onChange={event => setAddress({ ...address, la_mac_dinh: event.target.checked })} /> Đặt làm địa chỉ mặc định</label>
                            <button className="dt-button" disabled={busy || (data.ghn && !address.ghn_ward_id)}>{busy ? 'Đang lưu…' : 'Lưu địa chỉ'}</button>
                            <button className="dt-outline-button" disabled={busy} type="button" onClick={() => { setAddress(null); setError(''); setMessage(''); }}>Hủy</button>
                        </form>}
                    </section>}
                    {section === 'don-hang' && <section className="dt-shop-card dt-shop-form">
                        <form className="dt-account-search" role="search" key={query} onSubmit={event => {
                            event.preventDefault(); filterOrders(status, new FormData(event.currentTarget).get('q').trim());
                        }}>
                            <input name="q" type="search" defaultValue={query} aria-label="Tìm theo mã đơn hoặc tên sản phẩm" placeholder="Tìm theo mã đơn hoặc tên sản phẩm" maxLength={255} />
                            <button className="dt-outline-button">Tìm</button>
                        </form>
                        <nav className="dt-account-order-tabs" aria-label="Lọc trạng thái đơn hàng">
                            {Object.entries(orderTabs).map(([id, label]) => <button key={id} type="button" aria-pressed={status === id} onClick={() => filterOrders(id, query)}>{label}</button>)}
                        </nav>
                        <ErrorMessage message={ordersError} />
                        {!orders && !ordersError && <p role="status">Đang tải đơn hàng…</p>}
                        {orders && <>
                            {orders.data.length === 0 ? <div className="dt-account-empty"><p>{query || status ? 'Không tìm thấy đơn hàng phù hợp.' : 'Bạn chưa có đơn hàng nào.'}</p></div> : <OrderRows rows={orders.data} />}
                            {orders.last_page > 1 && <nav className="dt-page-controls" aria-label="Phân trang đơn hàng">
                                <button className="dt-outline-button" type="button" disabled={orders.current_page <= 1} onClick={() => filterOrders(status, query, orders.current_page - 1)}>Trước</button>
                                <span>{orders.current_page} / {orders.last_page}</span>
                                <button className="dt-outline-button" type="button" disabled={orders.current_page >= orders.last_page} onClick={() => filterOrders(status, query, orders.current_page + 1)}>Sau</button>
                            </nav>}
                        </>}
                    </section>}
                    {section === 'diem-thuong' && <section className="dt-shop-card dt-shop-form">
                        <h2>Số dư điểm</h2>
                        <p className="dt-account-points"><strong>{new Intl.NumberFormat('vi-VN').format(data.customer.diem_tich_luy)}</strong> điểm</p>
                        <p>Chưa có giao dịch điểm thưởng.</p>
                    </section>}
                </div>
            </div>}
        </div>
    </main>;
}

function CancelOrder({ code, onCancelled, onStale }) {
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [missing, setMissing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        setError('');
        if (!reason.trim()) {
            setMissing(true);
            event.currentTarget.elements.reason.focus();
            return;
        }
        setBusy(true);
        try {
            onCancelled(await shop(`don-hang/${encodeURIComponent(code)}/huy`, { method: 'post', data: { ly_do_huy: reason.trim() } }));
        } catch (error) {
            // The order changed or access ran out, so show what the server has now.
            if ([404, 409].includes(error.response?.status)) onStale(orderError(error));
            else setError(orderError(error));
        } finally {
            setBusy(false);
        }
    }

    if (!open) {
        return <div className="dt-order-cancel">
            <button type="button" className="dt-outline-button" onClick={() => setOpen(true)}>Hủy đơn hàng</button>
        </div>;
    }
    return <form className="dt-order-cancel" onSubmit={submit} noValidate>
        <label className="dt-shop-field">
            <span>Lý do hủy đơn</span>
            <textarea name="reason" rows={3} maxLength={1000} autoFocus value={reason}
                aria-invalid={missing || undefined} aria-describedby={missing ? 'dt-cancel-error' : undefined}
                onChange={event => { setReason(event.target.value); setMissing(false); }} />
        </label>
        {missing && <p className="dt-field-error" id="dt-cancel-error" role="alert">Nhập lý do hủy đơn.</p>}
        <ErrorMessage message={error} />
        <button type="submit" className="dt-button" disabled={busy}>{busy ? 'Đang hủy…' : 'Xác nhận hủy đơn'}</button>
        <button type="button" className="dt-outline-button" disabled={busy} onClick={() => setOpen(false)}>Giữ đơn hàng</button>
    </form>;
}

export function OrderPage({ code, success, customer }) {
    const { state } = useLocation();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [missing, setMissing] = useState(false);
    const [version, setVersion] = useState(0);
    const [actionError, setActionError] = useState('');
    const [message, setMessage] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        shop(`don-hang/${encodeURIComponent(code)}`, { signal: controller.signal }).then(result => {
            setData(result);
            setError('');
        }).catch(error => {
            if (controller.signal.aborted) return;
            if (error.response?.status === 404) {
                setData(null);
                setMissing(true);
            }
            setError(orderError(error));
        });
        return () => controller.abort();
    }, [code, version]);

    if (success && data) {
        return <main className="dt-order-success">
            <span className="dt-success-check"><Icon name="check" /></span>
            <h1>Đặt hàng thành công!</h1>
            <p>Cảm ơn bạn đã tin tưởng DTNEST.</p>
            <p>Mã đơn hàng <strong>#{data.order.ma_don_hang}</strong></p>
            <Link className="dt-button" to={`/don-hang/${code}`}>Theo dõi đơn hàng</Link>
            <Link className="dt-outline-button" to="/san-pham">Tiếp tục mua sắm</Link>
            {customer === null && <p>Xem lại sau này tại <Link to="/tra-cuu-don">Tra cứu đơn hàng</Link>.</p>}
        </main>;
    }

    const back = state?.back ?? (customer ? '/tai-khoan?muc=don-hang' : '/tra-cuu-don');
    const fromLookup = back.startsWith('/tra-cuu-don');
    const order = data?.order;
    const discount = Number(order?.tien_giam_gia);
    const shippingDiscount = Number(order?.tien_giam_van_chuyen);
    return <main>
        <ShopHeading title={success ? 'Xác nhận đặt hàng' : 'Theo dõi đơn hàng'} />
        <div className="dt-shell dt-shop-body dt-order-detail">
            <div className="dt-shop-narrow">
                <p><Link className="dt-order-back" to={back}><Icon name="arrowLeft" /> {fromLookup ? 'Tra cứu đơn hàng' : 'Đơn hàng của tôi'}</Link></p>
                <ErrorMessage message={error} />
                {!data && !error && <p role="status">Đang tải đơn hàng…</p>}
                {missing && !data && <div className="dt-shop-card dt-shop-form">
                    <p>{customer
                        ? 'Kiểm tra lại mã đơn. Đơn đặt không đăng nhập cần xác minh OTP ở trang tra cứu.'
                        : 'Phiên xem đơn có thể đã hết hạn. Xác minh lại OTP để xem đơn này.'}</p>
                    <Link className="dt-button" to="/tra-cuu-don">Tra cứu đơn hàng</Link>
                </div>}
                {data && <section className="dt-shop-card dt-shop-form">
                    <div className="dt-order-detail__heading">
                        <h2>#{order.ma_don_hang}</h2>
                        <p role="status"><span className="dt-account-order-state">{statusLabels[order.trang_thai]}</span></p>
                    </div>
                    <dl className="dt-order-meta">
                        <div><dt>Ngày đặt</dt><dd>{formatDate(order.ngay_tao)}</dd></div>
                        <div><dt>Hình thức</dt><dd>{methodLabels[order.phuong_thuc_thanh_toan]}</dd></div>
                        <div><dt>Thanh toán</dt><dd>{paymentLabels[order.trang_thai_thanh_toan]}</dd></div>
                    </dl>
                    {data.items.map(item => <p className="dt-order-line" key={item.id}><span>{item.ten_san_pham} · {item.ten_bien_the} × {item.so_luong}</span><strong>{formatPrice(item.thanh_tien)}</strong></p>)}
                    {discount > 0 && <>
                        <p className="dt-order-line"><span>Tạm tính</span><strong>{formatPrice(order.tien_hang)}</strong></p>
                        <p className="dt-order-line"><span>Giảm giá{order.ma_khuyen_mai && ` (${order.ma_khuyen_mai})`}</span><strong>−{formatPrice(discount)}</strong></p>
                    </>}
                    {/* The stored fee already has the shipping discount taken off. */}
                    <p className="dt-order-line">
                        <span>Phí vận chuyển{shippingDiscount > 0 && <small>Đã giảm {formatPrice(shippingDiscount)} với mã {order.ma_khuyen_mai_van_chuyen}</small>}</span>
                        <strong>{formatPrice(order.phi_van_chuyen)}</strong>
                    </p>
                    <p className="dt-order-line"><strong>Tổng cộng</strong><strong className="dt-money">{formatPrice(order.tong_tien)}</strong></p>
                    {data.history.length > 0 && <section className="dt-account-history">
                        <h2>Lịch sử đơn hàng</h2>
                        <ol>{data.history.map(entry => <li key={entry.id}><strong>{statusLabels[entry.trang_thai]}</strong><time dateTime={entry.ngay_tao?.slice(0, 10)}>{formatDate(entry.ngay_tao)}</time></li>)}</ol>
                    </section>}
                    <ErrorMessage message={actionError} />
                    {message && <p className="dt-otp" role="status">{message}</p>}
                    {order.can_cancel && <CancelOrder code={code}
                        onCancelled={result => { setData(result); setActionError(''); setMessage('Đơn hàng đã được hủy.'); }}
                        onStale={text => { setActionError(text); setVersion(version + 1); }} />}
                </section>}
            </div>
        </div>
    </main>;
}
