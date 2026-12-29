import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { shop } from '../services/shop';
import { formatPrice } from '../storefront/catalog';
import { formatDate, orderError, paymentLabels, statusLabels } from '../storefront/orders';
import { ErrorMessage, ShopHeading } from './ShoppingPages';

const methods = {
    phone: {
        label: 'Số điện thoại', field: 'Số điện thoại đặt hàng', type: 'tel', autoComplete: 'tel',
        placeholder: 'Ví dụ: 0901234567',
    },
    code: {
        label: 'Mã đơn hàng', field: 'Mã đơn hàng', type: 'text', autoComplete: 'off',
        placeholder: 'Mã bắt đầu bằng DH', hint: 'Mã OTP được gửi đến số điện thoại đã đặt đơn.',
    },
};

// Accept the usual ways of typing these. The server only takes the plain form.
function normalize(method, value) {
    if (method === 'phone') return value.replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');

    const code = value.trim().replace(/^#\s*/, '');
    return /^dh[0-9a-f]{24}$/i.test(code) ? code.toUpperCase() : code;
}

function problemWith(method, value) {
    if (method === 'phone') return /^0[0-9]{9}$/.test(value) ? '' : 'Nhập số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
    if (!value) return 'Nhập mã đơn hàng.';
    return /^[A-Za-z0-9_-]{1,255}$/.test(value) ? '' : 'Mã đơn chỉ gồm chữ cái không dấu, chữ số, dấu - và _.';
}

export default function OrderLookupPage({ customer }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [params, setParams] = useSearchParams();
    const page = params.get('page') ?? '1';
    const [step, setStep] = useState('loading');
    const [method, setMethod] = useState('phone');
    const [values, setValues] = useState({ phone: '', code: '' });
    const [challenge, setChallenge] = useState(null);
    const [otp, setOtp] = useState('');
    const [orders, setOrders] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [fieldError, setFieldError] = useState('');
    const [rejected, setRejected] = useState(false);
    const [notice, setNotice] = useState('');
    const [resendAt, setResendAt] = useState(0);
    const [now, setNow] = useState(Date.now);
    const verified = useRef(false);
    const browsing = step === 'loading' || step === 'results';
    const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));

    // A verified lookup stays open for a while, so a reload or "back" shows the orders again.
    useEffect(() => {
        if (!browsing) return;
        const controller = new AbortController();
        setOrders(null);
        setError('');
        shop('tra-cuu-don-hang', { signal: controller.signal, params: { page } })
            .then(result => {
                verified.current = true;
                setOrders(result);
                setStep('results');
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                if (error.response?.status === 401) {
                    if (verified.current) setNotice('Phiên tra cứu đã hết hạn. Vui lòng xác minh lại.');
                    verified.current = false;
                    setStep('enter');
                } else {
                    setError(orderError(error));
                    if (!verified.current) setStep('enter');
                }
            });
        return () => controller.abort();
    }, [browsing, page, attempt]);

    useEffect(() => {
        if (resendAt <= Date.now()) return;
        setNow(Date.now());
        const timer = setInterval(() => {
            setNow(Date.now());
            if (Date.now() >= resendAt) clearInterval(timer);
        }, 500);
        return () => clearInterval(timer);
    }, [resendAt]);

    function clearMessages() {
        setError('');
        setFieldError('');
        setRejected(false);
        setNotice('');
    }

    async function requestCode(target) {
        setBusy(true);
        clearMessages();
        try {
            const { demo_code: demoCode } = await shop('tra-cuu-don-hang/otp', { method: 'post', data: { [target.method]: target.value } });
            // Asking for a new code ends the earlier verified access.
            verified.current = false;
            setChallenge({ method: target.method, value: target.value, demoCode });
            setOtp('');
            setResendAt(Date.now() + 30_000);
            setStep('verify');
            return true;
        } catch (error) {
            const seconds = Number(error.response?.headers['retry-after']);
            if (seconds > 0) setResendAt(Date.now() + seconds * 1000);
            setError(orderError(error));
            return false;
        } finally {
            setBusy(false);
        }
    }

    function submitTarget(event) {
        event.preventDefault();
        const value = normalize(method, values[method]);
        const problem = problemWith(method, value);
        clearMessages();
        if (problem) {
            setFieldError(problem);
            event.currentTarget.elements.target.focus();
            return;
        }
        requestCode({ method, value });
    }

    async function verify(event) {
        event.preventDefault();
        const input = event.currentTarget.elements.otp;
        clearMessages();
        if (otp.length !== 6) {
            setFieldError('Mã OTP gồm 6 chữ số.');
            input.focus();
            return;
        }
        setBusy(true);
        try {
            await shop('tra-cuu-don-hang/xac-minh', { method: 'post', data: { otp } });
            if (challenge.method === 'code') {
                navigate(`/don-hang/${encodeURIComponent(challenge.value)}`, { state: { back: '/tra-cuu-don' } });
                return;
            }
            verified.current = true;
            if (params.has('page')) setParams({}, { replace: true });
            setStep('loading');
        } catch (error) {
            const message = error.response?.data?.errors?.otp?.[0];
            if (message) {
                setFieldError(message);
                setRejected(true);
            } else {
                setError(orderError(error));
            }
        } finally {
            setBusy(false);
        }
    }

    function startOver() {
        clearMessages();
        setOrders(null);
        setMethod('phone');
        setValues({ phone: '', code: '' });
        setChallenge(null);
        setOtp('');
        setResendAt(0);
        verified.current = false;
        setStep('enter');
        if (params.has('page')) setParams({}, { replace: true });
    }

    function openPage(next) {
        setParams(next > 1 ? { page: next } : {});
        window.scrollTo(0, 0);
    }

    return <main className="dt-lookup">
        <ShopHeading title="Tra cứu đơn hàng" />
        <div className="dt-shell dt-shop-body">
            {step === 'loading' && <p className="dt-lookup-loading" role="status">Đang tải đơn hàng…</p>}

            {step === 'enter' && <form className="dt-shop-card dt-shop-form dt-shop-narrow dt-lookup-form" onSubmit={submitTarget} noValidate>
                <h2>Tìm đơn hàng của bạn</h2>
                <p className="dt-lookup-form__lead">Nhập số điện thoại đã đặt hàng để nhận mã xác minh.</p>
                {notice && <p className="dt-otp" role="status">{notice}</p>}
                <fieldset className="dt-lookup-method">
                    <legend className="visually-hidden">Tra cứu bằng</legend>
                    {Object.entries(methods).map(([id, { label }]) => <label key={id}>
                        <input type="radio" name="method" value={id} checked={method === id} onChange={() => { setMethod(id); clearMessages(); }} />
                        <span>{label}</span>
                    </label>)}
                </fieldset>
                <label className="dt-shop-field">
                    <span>{methods[method].field}</span>
                    <input key={method} name="target" type={methods[method].type} autoComplete={methods[method].autoComplete}
                        placeholder={methods[method].placeholder} autoCapitalize="off" spellCheck={false} value={values[method]}
                        aria-invalid={fieldError ? true : undefined} aria-describedby={fieldError ? 'dt-lookup-error' : (methods[method].hint ? 'dt-lookup-hint' : undefined)}
                        onChange={event => { setValues({ ...values, [method]: event.target.value }); setFieldError(''); }} />
                </label>
                {fieldError && <p className="dt-field-error" id="dt-lookup-error" role="alert">{fieldError}</p>}
                {methods[method].hint && <p className="dt-lookup-hint" id="dt-lookup-hint">{methods[method].hint}</p>}
                <ErrorMessage message={error} />
                <button type="submit" className="dt-button" disabled={busy || wait > 0}>
                    {busy ? 'Đang gửi…' : wait > 0 ? `Lấy mã OTP sau ${wait}s` : 'Lấy mã OTP'}
                </button>
            </form>}

            {step === 'verify' && <form className="dt-shop-card dt-shop-form dt-shop-narrow dt-lookup-form" onSubmit={verify} noValidate>
                <h2>Nhập mã OTP</h2>
                <p className="dt-lookup-target">
                    {challenge.method === 'phone' ? 'Tra cứu đơn của số ' : 'Tra cứu đơn #'}<strong>{challenge.value}</strong>.
                    {' '}Mã có hiệu lực trong 5 phút.
                </p>
                {challenge.demoCode && <p className="dt-otp" role="status">Mã OTP thử nghiệm: <strong>{challenge.demoCode}</strong></p>}
                {notice && <p role="status">{notice}</p>}
                <label className="dt-shop-field">
                    <span>Mã OTP</span>
                    <input name="otp" inputMode="numeric" autoComplete="one-time-code" autoFocus value={otp}
                        aria-invalid={fieldError ? true : undefined} aria-describedby={fieldError ? 'dt-otp-error' : undefined}
                        onChange={event => { setOtp(event.target.value.replace(/\D/g, '').slice(0, 6)); setFieldError(''); setRejected(false); }} />
                </label>
                {fieldError && <div id="dt-otp-error">
                    <p className="dt-field-error" role="alert">{fieldError}</p>
                    {/* The server gives this same error when no guest order matches. */}
                    {rejected && <p className="dt-lookup-hint">
                        Nếu mã đã đúng, có thể không có đơn đặt không đăng nhập nào khớp. Hãy kiểm tra lại {methods[challenge.method].label.toLowerCase()}.
                    </p>}
                </div>}
                <ErrorMessage message={error} />
                <button type="submit" className="dt-button" disabled={busy}>{busy ? 'Đang xử lý…' : 'Xác minh'}</button>
                <button type="button" className="dt-outline-button" disabled={busy || wait > 0}
                    onClick={async event => {
                        const input = event.currentTarget.form.elements.otp;
                        if (!await requestCode(challenge)) return;
                        setNotice('Đã gửi mã mới.');
                        input.focus();
                    }}>
                    {wait > 0 ? `Gửi lại mã (${wait}s)` : 'Gửi lại mã'}
                </button>
                <button type="button" className="dt-text-button" disabled={busy} onClick={() => { clearMessages(); setStep('enter'); }}>
                    Đổi số điện thoại hoặc mã đơn
                </button>
            </form>}

            {(step === 'enter' || step === 'verify') && <p className="dt-lookup-account">
                {customer
                    ? <>Đơn đặt bằng tài khoản nằm ở <Link to="/tai-khoan?muc=don-hang">Đơn hàng của tôi</Link>.</>
                    : <>Đã đặt hàng bằng tài khoản? <Link to="/dang-nhap">Đăng nhập để xem</Link>.</>}
            </p>}

            {step === 'results' && <section className="dt-lookup-results" aria-labelledby="dt-lookup-results-title">
                <div className="dt-lookup-results__heading">
                    <div>
                        <p className="dt-lookup-results__eyebrow">Kết quả tra cứu</p>
                        <h2 id="dt-lookup-results-title">Đơn hàng tìm thấy{orders && <span>{orders.total}</span>}</h2>
                    </div>
                    <button type="button" className="dt-outline-button" onClick={startOver}>Tra cứu khác</button>
                </div>
                <ErrorMessage message={error} />
                {error && <button type="button" className="dt-outline-button" onClick={() => setAttempt(attempt + 1)}>Thử lại</button>}
                {!orders && !error && <p role="status">Đang tải đơn hàng…</p>}
                {orders?.data.length === 0 && <div className="dt-shop-card dt-account-empty">
                    <p>Trang này không có đơn hàng nào.</p>
                    <button type="button" className="dt-outline-button" onClick={() => openPage(1)}>Về trang đầu</button>
                </div>}
                {orders?.data.length > 0 && <ul className="dt-lookup-list">
                    {orders.data.map(order => <li className="dt-shop-card dt-lookup-order" key={order.id}>
                        <div className="dt-lookup-order__topline">
                            <div><small>Mã đơn hàng</small><strong className="dt-lookup-order__code">#{order.ma_don_hang}</strong></div>
                            <span className="dt-account-order-state">{statusLabels[order.trang_thai]}</span>
                        </div>
                        <dl className="dt-lookup-order__meta">
                            <div><dt>Ngày đặt</dt><dd>{formatDate(order.ngay_tao)}</dd></div>
                            <div><dt>Thanh toán</dt><dd>{paymentLabels[order.trang_thai_thanh_toan]}</dd></div>
                        </dl>
                        <div className="dt-lookup-order__footer">
                            <div><small>Tổng thanh toán</small><strong className="dt-money">{formatPrice(order.tong_tien)}</strong></div>
                            <Link className="dt-outline-button" to={`/don-hang/${order.ma_don_hang}`}
                                state={{ back: location.pathname + location.search }} aria-label={`Xem chi tiết đơn ${order.ma_don_hang}`}>Xem chi tiết</Link>
                        </div>
                    </li>)}
                </ul>}
                {orders?.last_page > 1 && <nav className="dt-page-controls" aria-label="Phân trang đơn hàng">
                    <button className="dt-outline-button" type="button" disabled={orders.current_page <= 1} onClick={() => openPage(orders.current_page - 1)}>Trước</button>
                    <span>{orders.current_page} / {orders.last_page}</span>
                    <button className="dt-outline-button" type="button" disabled={orders.current_page >= orders.last_page} onClick={() => openPage(orders.current_page + 1)}>Sau</button>
                </nav>}
                <p className="dt-lookup-account">Vì bảo mật, phiên tra cứu tự hết hạn sau 15 phút.</p>
            </section>}
        </div>
    </main>;
}
