import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { requestMessage, shop } from '../services/shop';
import { formatPrice } from '../storefront/catalog';

const expiry = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
});

export default function CustomerVouchers({ onExpired }) {
    const [rows, setRows] = useState(null);
    const [tab, setTab] = useState('saved');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);

    function failure(reason) {
        if (reason.response?.status === 401) onExpired();
        else setError(requestMessage(reason));
    }

    useEffect(() => {
        const controller = new AbortController();
        setError('');
        shop('voucher', { signal: controller.signal }).then(setRows)
            .catch(reason => { if (!controller.signal.aborted) failure(reason); });
        return () => controller.abort();
    }, [attempt]);

    async function update(ma, removeId) {
        setBusy(true);
        setNotice('');
        setError('');
        try {
            const result = removeId ? await shop(`voucher/${removeId}`, { method: 'delete' })
                : await shop('voucher', { method: 'post', data: { ma } });
            setRows(result);
            if (!removeId) {
                setTab('saved');
                setCode('');
            }
            setNotice(removeId ? `Đã bỏ lưu mã ${ma}.` : `Đã lưu mã ${ma.toUpperCase()}.`);
        } catch (reason) {
            failure(reason);
        } finally {
            setBusy(false);
        }
    }

    const saved = rows?.filter(row => row.saved) ?? [];
    const offers = rows?.filter(row => !row.saved) ?? [];
    const current = tab === 'saved' ? saved : offers;
    return <section className="dt-shop-card dt-shop-form dt-wallet">
        <form className="dt-account-search" onSubmit={event => {
            event.preventDefault();
            update(code.trim());
        }}>
            <input required aria-label="Mã voucher" maxLength={50} value={code} disabled={busy}
                onChange={event => setCode(event.target.value)} placeholder="Nhập mã voucher bạn có" />
            <button className="dt-button" disabled={busy || !code.trim() || !rows}>Lưu mã</button>
        </form>
        <p className="dt-address-note">Khi đặt hàng, bạn có thể chọn một mã giảm tiền hàng và một mã giảm phí vận chuyển. Lưu mã không giữ lượt sử dụng.</p>
        {error && <p role="alert" className="dt-shop-error">{error} {!rows && <button className="dt-text-button" onClick={() => setAttempt(n => n + 1)}>Thử lại</button>}</p>}
        {notice && <p role="status">{notice}</p>}
        {!rows && !error && <p role="status">Đang tải voucher…</p>}
        {rows && <>
            <nav className="dt-account-order-tabs" aria-label="Danh sách voucher">
                <button aria-pressed={tab === 'saved'} onClick={() => setTab('saved')}>Đã lưu ({saved.length})</button>
                <button aria-pressed={tab === 'offers'} onClick={() => setTab('offers')}>Có thể lưu ({offers.length})</button>
            </nav>
            {!current.length && <div className="dt-account-empty">
                <p>{tab === 'saved' ? 'Bạn chưa lưu voucher nào.' : 'Chưa có ưu đãi mới.'}</p>
                {tab === 'saved' && offers.length > 0 && <button className="dt-outline-button" onClick={() => setTab('offers')}>Xem ưu đãi</button>}
            </div>}
            <div className="dt-wallet-list">{current.map(row => <article className="dt-wallet-item" key={row.id}>
                <div className="dt-account-heading"><strong><Icon name="ticket" /> {row.ma}</strong>
                    <small>{row.pham_vi_ap_dung === 'ORDER' ? 'Tiền hàng' : 'Phí vận chuyển'}</small>
                </div>
                <h2>{row.ten}</h2>
                <p>Giảm {row.loai_giam_gia === 'PERCENTAGE' ? Number(row.gia_tri_giam).toLocaleString('vi-VN') + '%' : formatPrice(row.gia_tri_giam)}
                    {row.muc_giam_toi_da != null && `, tối đa ${formatPrice(row.muc_giam_toi_da)}`}
                    {Number(row.gia_tri_don_toi_thieu) > 0 && ` · Đơn từ ${formatPrice(row.gia_tri_don_toi_thieu)}`}</p>
                {row.mo_ta && <details><summary>Chi tiết</summary><p>{row.mo_ta}</p></details>}
                <small>Hạn dùng {expiry.format(new Date(row.ngay_ket_thuc))} (giờ Việt Nam)</small>
                {row.unavailable && <small className="dt-shop-error">{row.unavailable}</small>}
                <div className="dt-wallet-actions">
                    <button className={row.saved ? 'dt-text-button' : 'dt-outline-button'} disabled={busy}
                        onClick={() => update(row.ma, row.saved ? row.id : null)}>{row.saved ? 'Bỏ lưu' : 'Lưu mã'}</button>
                    {row.saved && !row.unavailable && <button className="dt-outline-button" onClick={async () => {
                        setError(''); setNotice('');
                        try {
                            await navigator.clipboard.writeText(row.ma);
                            setNotice(`Đã sao chép mã ${row.ma}.`);
                        } catch {
                            setError('Không thể sao chép tự động. Bạn có thể chọn mã trực tiếp khi đặt hàng.');
                        }
                    }}>Sao chép mã</button>}
                </div>
            </article>)}</div>
        </>}
    </section>;
}
