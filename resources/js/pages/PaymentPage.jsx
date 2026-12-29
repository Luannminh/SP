import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { requestMessage, shop } from '../services/shop';
import { formatPrice } from '../storefront/catalog';
import { ErrorMessage, ShopHeading } from './ShoppingPages';

const titles = {
    PENDING: 'Đang xác nhận thanh toán',
    PAID: 'Thanh toán thành công',
    CANCELLED: 'Yêu cầu thanh toán đã hủy',
    FAILED: 'Thanh toán thất bại',
    EXPIRED: 'Liên kết đã hết hạn',
};

export default function PaymentPage({ code }) {
    const path = 'thanh-toan/' + encodeURIComponent(code);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [busy, setBusy] = useState(false);
    const [stopped, setStopped] = useState(false);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        if (busy) return;
        const controller = new AbortController();
        const { signal } = controller;
        const deadline = Date.now() + 60000;
        let timer;
        setStopped(false);
        async function check() {
            try {
                const payment = await shop(path, { signal, timeout: 18000 });
                if (signal.aborted) return;
                setResult(payment);
                setError('');
                if (payment.status !== 'PENDING' || payment.orderCancelled) return;
            } catch (error) {
                if (signal.aborted) return;
                setError(requestMessage(error));
                if (error.response && error.response.status < 500) {
                    setStopped(true);
                    return;
                }
            }
            if (Date.now() + 4000 < deadline) timer = setTimeout(check, 4000);
            else setStopped(true);
        }
        check();
        return () => { clearTimeout(timer); controller.abort(); };
    }, [path, revision, busy]);

    async function act(action) {
        if (busy || (action === 'huy' && !window.confirm('Hủy liên kết thanh toán này? Đơn hàng vẫn được giữ.'))) return;
        setBusy(true);
        setError('');
        setActionError('');
        try {
            const next = await shop(path + '/' + action, { method: 'post', data: { id: result.id }, timeout: 25000 });
            setResult(next);
            if (action === 'thu-lai' && next.checkoutUrl) window.location.assign(next.checkoutUrl);
        } catch (error) {
            setActionError(requestMessage(error));
            setStopped(true);
        } finally {
            setBusy(false);
        }
    }

    const title = result?.review && result.status !== 'PAID' ? 'Cần đối soát thanh toán'
        : result?.orderCancelled ? 'Đơn hàng đã hủy' : result?.expired ? titles.EXPIRED : titles[result?.status] ?? 'Kiểm tra thanh toán';
    return <main>
        <ShopHeading title="Thanh toán qua payOS" />
        <div className="dt-shell dt-shop-body">
            <section className="dt-shop-card dt-shop-form dt-shop-narrow dt-payment">
                <h2 role="status">{title}</h2>
                <p>Đơn hàng <strong className="dt-payment-code">#{code}</strong></p>
                <ErrorMessage message={error} />
                <ErrorMessage message={actionError} />
                {result && <>
                    <p className="dt-order-line"><span>Tổng đơn hàng</span><strong className="dt-money">{formatPrice(result.amount)}</strong></p>
                    <p className="dt-order-line"><span>Đã nhận</span><strong>{formatPrice(result.received)}</strong></p>
                    {result.review && <p role="alert">Giao dịch cần được cửa hàng kiểm tra. Vui lòng giữ biên lai và không chuyển thêm tiền.</p>}
                    {!result.synced && <p>Chưa nhận được kết quả cuối cùng từ payOS. Vui lòng chờ xác nhận.</p>}
                    {result.status === 'PENDING' && !result.orderCancelled && !result.review && <p>
                        {stopped ? 'Đã tạm dừng kiểm tra tự động.' : 'Đang kiểm tra với payOS…'} Nếu đã chuyển khoản, vui lòng không thanh toán lần nữa.
                    </p>}
                    {result.canRetry && <p>Bạn có thể tạo liên kết mới cho đơn hàng này. Tổng tiền được giữ nguyên.</p>}
                    {result.checkoutUrl && !busy && !error && <a className="dt-button" href={result.checkoutUrl}>Tiếp tục tại payOS</a>}
                    {result.canRetry && <button className="dt-button" disabled={busy} onClick={() => act('thu-lai')}>Thanh toán lại</button>}
                    {result.canCancel && <button className="dt-text-button" disabled={busy} onClick={() => act('huy')}>Hủy liên kết</button>}
                </>}
                {busy && <p role="status">Đang xử lý…</p>}
                {stopped && <button className="dt-outline-button" disabled={busy} onClick={() => setRevision(value => value + 1)}>Kiểm tra lại</button>}
                <Link className="dt-outline-button" to={'/don-hang/' + encodeURIComponent(code)}>Xem chi tiết đơn hàng</Link>
            </section>
        </div>
    </main>;
}
