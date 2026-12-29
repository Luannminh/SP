import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { EditButton } from './AdminProducts';
import { requestMessage } from '../services/shop';
import { formatPrice } from '../storefront/catalog';

const resource = 'khuyen-mai';
const maxMoney = 999999999999;
const dateFields = ['ngay_bat_dau', 'ngay_ket_thuc'];
const scopes = { ORDER: 'Tiền hàng', SHIPPING: 'Phí vận chuyển' };
const initialFilters = { page: 1, q: '', active: '', scope: '' };

// PostgreSQL returns timestamps such as "2026-12-09 09:02:25.723745+07".
function timestamp(value) {
    return Date.parse(value.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
}

function vietnamTime(value) {
    return new Date(timestamp(value) + 7 * 3600000).toISOString().slice(0, 19);
}

function displayTime(value) {
    const [day, time] = vietnamTime(value).split('T');
    return day.split('-').reverse().join('/') + ' · ' + time.slice(0, 5);
}

function voucherState(row, now) {
    if (!row.dang_hoat_dong) return ['Đã tắt', ''];
    if (now < timestamp(row.ngay_bat_dau)) return ['Chưa bắt đầu', 'is-upcoming'];
    if (now >= timestamp(row.ngay_ket_thuc)) return ['Hết hạn', ''];
    if (row.gioi_han_su_dung != null && row.so_lan_da_dung >= row.gioi_han_su_dung) return ['Hết lượt', 'is-full'];
    return ['Đang áp dụng', 'is-on'];
}

function VoucherForm({ row, busy, save, onError }) {
    const [type, setType] = useState(row.loai_giam_gia ?? 'PERCENTAGE');
    const [scope, setScope] = useState(row.pham_vi_ap_dung ?? 'ORDER');
    const percent = type === 'PERCENTAGE';

    function submit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const data = Object.fromEntries([...form].map(([name, value]) => [name, value.trim() || null]));
        data.dang_hoat_dong = form.has('dang_hoat_dong');
        data.hien_thi_tai_khoan = form.has('hien_thi_tai_khoan');
        data.ma = data.ma?.toUpperCase();
        if (!data.ma || !data.ten) return onError('Vui lòng nhập mã và tên voucher.');
        if (data.ngay_ket_thuc <= data.ngay_bat_dau) return onError('Thời điểm kết thúc phải sau thời điểm bắt đầu.');
        for (const key of dateFields) {
            if (data[key].length === 16) data[key] += ':00';
            // Leave unchanged timestamps intact, including sub-second precision.
            if (row.id && data[key] === vietnamTime(row[key])) delete data[key];
            else data[key] += '+07:00';
        }
        if (row.id) {
            for (const key of Object.keys(data)) {
                if (String(data[key] ?? '') === String(row[key] ?? '')) delete data[key];
            }
        }
        save(data);
    }

    return <form onSubmit={submit}>
        <fieldset disabled={busy} className="adm-field-grid">
            <label>Mã voucher *
                <input name="ma" required maxLength={50} defaultValue={row.ma} pattern="[a-zA-Z0-9_\-]+"
                    placeholder="VD: SALE10" title="Chỉ dùng chữ cái A–Z, số, dấu gạch ngang hoặc gạch dưới." />
            </label>
            <label>Tên voucher *<input name="ten" required maxLength={255} defaultValue={row.ten} placeholder="VD: Ưu đãi cuối năm" /></label>
            <label className="adm-wide">Phạm vi áp dụng
                <select name="pham_vi_ap_dung" value={scope} onChange={event => setScope(event.target.value)}>
                    {Object.entries(scopes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                {scope === 'SHIPPING' && <small>Đơn tối thiểu tính theo tiền hàng trước giảm. Chọn giảm 100% và để trống mức giảm tối đa để miễn phí vận chuyển.</small>}
            </label>
            <label>Loại giảm giá
                <select name="loai_giam_gia" value={type} onChange={event => setType(event.target.value)}>
                    <option value="PERCENTAGE">Phần trăm (%)</option>
                    <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                </select>
            </label>
            <label>{percent ? 'Tỷ lệ giảm (%)' : 'Số tiền giảm (đ)'} *
                <input name="gia_tri_giam" type="number" required min={percent ? 0.01 : 1} max={percent ? 100 : maxMoney}
                    step={percent ? 0.01 : 1} defaultValue={row.gia_tri_giam} />
            </label>
            <label>Đơn tối thiểu (đ) *
                <input name="gia_tri_don_toi_thieu" type="number" required min="0" max={maxMoney} defaultValue={row.gia_tri_don_toi_thieu ?? 0} />
            </label>
            <label>Giảm tối đa (đ)
                <input name="muc_giam_toi_da" type="number" min="1" max={maxMoney} defaultValue={row.muc_giam_toi_da ?? ''} placeholder="Không giới hạn" />
            </label>
            <label>Giới hạn lượt dùng toàn hệ thống
                <input name="gioi_han_su_dung" type="number" min={Math.max(1, row.so_lan_da_dung ?? 0)} max="2147483647"
                    defaultValue={row.gioi_han_su_dung ?? ''} placeholder="Không giới hạn" />
            </label>
            <label className="adm-check"><input name="dang_hoat_dong" type="checkbox" defaultChecked={row.dang_hoat_dong ?? true} /> Bật voucher</label>
            <label className="adm-check adm-wide"><input name="hien_thi_tai_khoan" type="checkbox" defaultChecked={row.hien_thi_tai_khoan ?? false} />
                Hiển thị trong mục “Voucher của tôi” của mọi khách hàng khi mã còn hiệu lực</label>
            {dateFields.map((key, index) => <label key={key}>{index ? 'Kết thúc' : 'Bắt đầu'} (giờ Việt Nam) *
                <input type="datetime-local" name={key} step="1" required defaultValue={row[key] ? vietnamTime(row[key]) : ''} />
            </label>)}
            <label className="adm-wide">Mô tả<textarea name="mo_ta" rows="2" maxLength={5000} defaultValue={row.mo_ta ?? ''} /></label>
        </fieldset>
        <button className="adm-primary" disabled={busy}>{busy ? 'Đang lưu…' : row.id ? 'Lưu thay đổi' : 'Tạo voucher'}</button>
    </form>;
}

function VoucherRow({ row, now, busy, edit, toggle, remove }) {
    const [state, color] = voucherState(row, now);
    const limit = row.gioi_han_su_dung;
    return <tr>
        <td data-label="Voucher"><strong className="adm-voucher-code">{row.ma}</strong><small>{row.ten}</small>
            <small>{row.hien_thi_tai_khoan ? 'Giới thiệu trên tài khoản' : 'Chỉ khi biết mã'}</small></td>
        <td data-label="Ưu đãi">
            <strong>{row.loai_giam_gia === 'PERCENTAGE' ? Number(row.gia_tri_giam).toLocaleString('vi-VN') + '%' : formatPrice(row.gia_tri_giam)}</strong>
            <small>{scopes[row.pham_vi_ap_dung]}</small>
            <small>{Number(row.gia_tri_don_toi_thieu) ? 'Đơn từ ' + formatPrice(row.gia_tri_don_toi_thieu) : 'Mọi đơn hàng'}</small>
            {row.muc_giam_toi_da != null && <small>Tối đa {formatPrice(row.muc_giam_toi_da)}</small>}
        </td>
        <td data-label="Thời gian (VN)">
            <time dateTime={new Date(timestamp(row.ngay_bat_dau)).toISOString()}>{displayTime(row.ngay_bat_dau)}</time>
            <small>Đến {displayTime(row.ngay_ket_thuc)}</small>
        </td>
        <td data-label="Lượt dùng">
            {row.so_lan_da_dung} / {limit ?? '∞'}
            {limit != null && <progress value={row.so_lan_da_dung} max={limit} aria-label={'Lượt dùng ' + row.ma} />}
        </td>
        <td data-label="Trạng thái"><span className={'adm-badge ' + color}>{state}</span></td>
        <td><div className="adm-actions">
            <EditButton label={`Sửa voucher ${row.ma}`} disabled={busy} onClick={edit} />
            <button className="adm-neutral" disabled={busy} onClick={toggle}>{row.dang_hoat_dong ? 'Tắt' : 'Bật'}</button>
            <button className="adm-warn" disabled={busy || row.so_lan_da_dung > 0} aria-label={'Xóa ' + row.ma}
                title={row.so_lan_da_dung > 0 ? 'Mã đã được dùng, chỉ có thể tắt' : 'Xóa voucher'} onClick={remove}><Icon name="trash" /></button>
        </div></td>
    </tr>;
}

export default function AdminVouchers({ request, expire }) {
    const [filters, setFilters] = useState(initialFilters);
    const [result, setResult] = useState(null);
    const [editor, setEditor] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [now, setNow] = useState(Date.now);
    const dialog = useRef(null);
    const alert = useRef(null);

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const { page, q, active, scope } = filters;
        setResult(null);
        setError('');
        request(resource, {
            params: { page, q: q || undefined, dang_hoat_dong: active || undefined, pham_vi_ap_dung: scope || undefined },
            signal: controller.signal,
        }).then(data => {
            if (controller.signal.aborted) return;
            if (page > data.last_page) setFilters({ ...filters, page: data.last_page });
            else setResult(data);
        }).catch(err => {
            if (controller.signal.aborted) return;
            if ([401, 403].includes(err.response?.status)) expire();
            else setError(requestMessage(err));
        });
        return () => controller.abort();
    }, [filters]);

    useEffect(() => {
        if (editor && !dialog.current.open) dialog.current.showModal();
        alert.current?.scrollIntoView({ block: 'nearest' });
    }, [editor]);

    function open(row, deleting = false) {
        setEditor({ row, deleting });
        setNotice('');
    }

    async function mutate(path, method, data, message) {
        setBusy(true);
        setNotice('');
        setError('');
        try {
            await request(path, { method, data });
            if (editor) dialog.current.close();
            setNotice(message);
            setFilters(method === 'post' ? { ...initialFilters } : { ...filters });
        } catch (err) {
            if ([401, 403].includes(err.response?.status)) expire();
            else if (editor) setEditor({ ...editor, error: requestMessage(err) });
            else setError(requestMessage(err));
        } finally {
            setBusy(false);
        }
    }

    const row = editor?.row;
    const path = row?.id ? resource + '/' + row.id : resource;
    return <section className="adm-vouchers">
        <div className="adm-heading">
            <h1>Quản lý voucher</h1>
            <button className="adm-primary" disabled={busy} onClick={() => open({})}><Icon name="plus" /> Thêm voucher</button>
        </div>
        <div className="adm-filters">
            <form role="search" key={filters.q} onSubmit={event => {
                event.preventDefault();
                setNotice('');
                setFilters({ ...filters, page: 1, q: event.currentTarget.elements.q.value.trim() });
            }}>
                <input type="search" name="q" aria-label="Tìm theo mã hoặc tên voucher" placeholder="Tìm theo mã hoặc tên voucher…" maxLength={255} defaultValue={filters.q} />
                <button className="adm-neutral" disabled={busy}>Tìm</button>
            </form>
            <select aria-label="Lọc theo phạm vi áp dụng" disabled={busy} value={filters.scope} onChange={event => {
                setNotice('');
                setFilters({ ...filters, page: 1, scope: event.target.value });
            }}>
                <option value="">Mọi phạm vi</option>
                {Object.entries(scopes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select aria-label="Lọc theo trạng thái bật tắt" disabled={busy} value={filters.active} onChange={event => {
                setNotice('');
                setFilters({ ...filters, page: 1, active: event.target.value });
            }}>
                <option value="">Tất cả voucher</option><option value="1">Đang bật</option><option value="0">Đã tắt</option>
            </select>
        </div>
        {error && <p className="adm-error" role="alert">{error} <button className="adm-neutral" onClick={() => setFilters({ ...filters })}>Tải lại</button></p>}
        {notice && <p role="status">{notice}</p>}
        {!result && !error && <p role="status">Đang tải voucher…</p>}
        {result && <div className="adm-card adm-table">
            <table>
                <thead><tr>{['Voucher', 'Ưu đãi', 'Thời gian (VN)', 'Lượt dùng', 'Trạng thái', 'Thao tác'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
                <tbody>{result.data.map(item => <VoucherRow key={item.id} row={item} now={now} busy={busy}
                    edit={() => open(item)} remove={() => open(item, true)}
                    toggle={() => mutate(resource + '/' + item.id + '/trang-thai', 'patch', { dang_hoat_dong: !item.dang_hoat_dong },
                        (item.dang_hoat_dong ? 'Đã tắt ' : 'Đã bật ') + item.ma + '.')} />)}</tbody>
            </table>
            <div className="adm-table-caption">
                {result.total ? <span>{result.from}–{result.to} / {result.total} voucher</span> : 'Không tìm thấy voucher.'}
                {result.last_page > 1 && <nav className="adm-pagination" aria-label="Phân trang voucher">
                    <button className="adm-neutral" disabled={busy || filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Trước</button>
                    <span>{filters.page} / {result.last_page}</span>
                    <button className="adm-neutral" disabled={busy || filters.page >= result.last_page} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Sau</button>
                </nav>}
            </div>
        </div>}
        <dialog ref={dialog} className="adm-card" aria-labelledby="voucher-heading" onClose={() => setEditor(null)} onCancel={event => { if (busy) event.preventDefault(); }}>
            {editor && <>
                <div className="adm-heading">
                    <h2 id="voucher-heading">{editor.deleting ? 'Xóa voucher' : row.id ? 'Cập nhật voucher' : 'Thêm voucher'}</h2>
                    <button className="adm-neutral" disabled={busy} onClick={() => dialog.current.close()}>{editor.deleting ? 'Hủy' : 'Đóng'}</button>
                </div>
                {editor.deleting ? <>
                    <p>Xóa vĩnh viễn voucher <strong>{row.ma}</strong>? Thao tác này không thể hoàn tác.</p>
                    <button className="adm-primary" disabled={busy} onClick={() => mutate(path, 'delete', null, 'Đã xóa ' + row.ma + '.')}>Xác nhận xóa</button>
                </> : <VoucherForm row={row} busy={busy} onError={error => setEditor({ ...editor, error })}
                    save={data => mutate(path, row.id ? 'patch' : 'post', data, 'Đã lưu voucher ' + (data.ma ?? row.ma) + '.')} />}
                {!busy && editor.error && <p role="alert" className="adm-error" ref={alert}>{editor.error}</p>}
            </>}
        </dialog>
    </section>;
}
