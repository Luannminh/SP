import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { requestMessage } from '../services/shop';
import { formatPrice } from '../storefront/catalog';

export const operations = {
    'lo-hang': { title: 'Lô hàng', icon: 'boxes' },
    'don-hang': { title: 'Đơn hàng', icon: 'clipboardCheck' },
    'hoa-don': { title: 'Hóa đơn', icon: 'receipt' },
};

const orderStates = {
    PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PROCESSING: 'Đang chuẩn bị',
    SHIPPING: 'Đang giao', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy',
};
const paymentStates = { UNPAID: 'Chưa thu tiền', PAID: 'Đã thanh toán', FAILED: 'Thất bại', REFUNDED: 'Đã hoàn tiền' };
const invoiceStates = { DRAFT: 'Nháp', ISSUED: 'Đã phát hành', CANCELLED: 'Đã hủy' };
const stockTypes = { IMPORT: 'Nhập kho', EXPORT: 'Xuất kho', ADJUSTMENT: 'Điều chỉnh', RETURN: 'Hoàn tồn' };
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });

function date(value) {
    return value ? value.slice(0, 10).split('-').reverse().join('/') : '—';
}

function Table({ headings, rows, render, empty = 'Chưa có dữ liệu.' }) {
    return <div className="adm-card adm-table">
        <table><thead><tr>{headings.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.id}>{render(row).map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
        </table>
        {rows.length === 0 && <p className="adm-table-caption">{empty}</p>}
    </div>;
}

function Pages({ result, onPage }) {
    if (result.last_page <= 1) return null;
    return <nav className="adm-pagination" aria-label="Phân trang">
        <button className="adm-neutral" type="button" disabled={result.current_page === 1} onClick={() => onPage(result.current_page - 1)}>Trước</button>
        <span>{result.current_page} / {result.last_page}</span>
        <button className="adm-neutral" type="button" disabled={result.current_page >= result.last_page} onClick={() => onPage(result.current_page + 1)}>Sau</button>
    </nav>;
}

function Field({ name, label, value = '', type = 'text', required = false, ...props }) {
    return <label>{label}<input name={name} type={type} defaultValue={value ?? ''} required={required} {...props} /></label>;
}

function payload(event) {
    event.preventDefault();
    return Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value === '' ? null : value]));
}

export function StockForm({ lot, variants, onSave, busy, variantId = '' }) {
    return <form onSubmit={event => onSave(payload(event))}>
        <div className="adm-field-grid">
            {!lot && <label className="adm-wide">Biến thể<select name="id_bien_the" required defaultValue={variantId}>
                <option value="">Chọn biến thể</option>
                {variants.map(item => <option key={item.id} value={item.id}>{item.ma_sku} · {item.ten_bien_the}</option>)}
            </select></label>}
            <Field name="ma_lo" label="Mã lô" value={lot?.ma_lo} required />
            <Field name="ngay_san_xuat" label="Ngày sản xuất" type="date" value={lot?.ngay_san_xuat} />
            <Field name="han_su_dung" label="Hạn sử dụng" type="date" value={lot?.han_su_dung} required />
            <Field name="gia_von" label="Giá vốn" type="number" min="0" step="any" value={lot?.gia_von} />
            {!lot && <Field name="so_luong_ban_dau" label="Số lượng nhập" type="number" min="1" required />}
        </div>
        <button className="adm-primary" disabled={busy}>{lot ? 'Lưu thông tin lô' : 'Nhập lô'}</button>
    </form>;
}

function LotDetails({ data, mutate, busy, load }) {
    const { lot, transactions } = data;
    return <>
        <p><strong>{lot.ma_lo}</strong> · Còn {lot.so_luong_con_lai} · Hạn dùng {date(lot.han_su_dung)}</p>
        <StockForm key={lot.id} lot={lot} busy={busy} onSave={body => mutate(`lo-hang/${lot.id}`, 'patch', body)} />
        <form className="adm-operation-block" onSubmit={event => {
            const form = payload(event);
            mutate(`lo-hang/${lot.id}/dieu-chinh`, 'post', {
                so_luong: Number(form.quantity) * (form.direction === 'minus' ? -1 : 1), ly_do: form.ly_do,
            }, event.currentTarget);
        }}>
            <h3>Điều chỉnh tồn</h3>
            <div className="adm-field-grid">
                <label>Loại điều chỉnh<select name="direction"><option value="plus">Tăng tồn</option><option value="minus">Giảm tồn</option></select></label>
                <Field name="quantity" label="Số lượng" type="number" min="1" required />
                <Field name="ly_do" label="Lý do" required />
            </div>
            <button className="adm-primary" disabled={busy}>Ghi điều chỉnh</button>
        </form>
        <section className="adm-operation-block"><h3>Lịch sử kho</h3>
            <Table headings={['Ngày', 'Giao dịch', 'Thay đổi', 'Tồn biến thể sau', 'Người xử lý', 'Ghi chú']} rows={transactions.data} render={row => [
                date(row.ngay_tao), stockTypes[row.loai_giao_dich], row.so_luong_thay_doi, row.ton_sau, row.nguoi_thuc_hien ?? 'Hệ thống', row.ghi_chu ?? '—',
            ]} />
            <Pages result={transactions} onPage={page => load(lot.id, page)} />
        </section>
    </>;
}

function OrderDetails({ data, mutate, busy }) {
    const { order, items, history, next_states: states } = data;
    return <>
        <dl className="adm-summary">
            <div><dt>Người nhận</dt><dd>{order.ten_khach_hang} · {order.sdt_khach_hang}</dd></div>
            <div><dt>Địa chỉ</dt><dd>{order.dia_chi_giao_hang}</dd></div>
            {order.email_khach_hang && <div><dt>Email</dt><dd>{order.email_khach_hang}</dd></div>}
            {order.ghi_chu_khach_hang && <div><dt>Ghi chú của khách</dt><dd>{order.ghi_chu_khach_hang}</dd></div>}
            <div><dt>Trạng thái</dt><dd>{orderStates[order.trang_thai]}</dd></div>
            <div><dt>Thanh toán</dt><dd>{order.phuong_thuc_thanh_toan} · {paymentStates[order.trang_thai_thanh_toan]}</dd></div>
            <div><dt>Tiền hàng</dt><dd>{formatPrice(order.tien_hang)}</dd></div>
            <div><dt>Vận chuyển</dt><dd>{formatPrice(order.phi_van_chuyen)}</dd></div>
            <div><dt>Giảm giá</dt><dd>{formatPrice(order.tien_giam_gia)}</dd></div>
            <div><dt>Tổng cộng</dt><dd>{formatPrice(order.tong_tien)}</dd></div>
        </dl>
        <Table headings={['Sản phẩm', 'Quy cách', 'SL', 'Đơn giá', 'Thành tiền']} rows={items} render={row => [
            row.ten_san_pham, row.ten_bien_the, row.so_luong, formatPrice(row.don_gia), formatPrice(row.thanh_tien),
        ]} />
        {states.length > 0 && <form className="adm-operation-block" key={order.trang_thai} onSubmit={event => mutate(`don-hang/${order.id}/trang-thai`, 'patch', payload(event))}>
            <h3>Cập nhật trạng thái</h3>
            <div className="adm-field-grid">
                <label>Trạng thái mới<select name="trang_thai" required>{states.map(state => <option key={state} value={state}>{orderStates[state]}</option>)}</select></label>
                <Field name="ghi_chu" label="Ghi chú hoặc lý do hủy" maxLength={1000} />
            </div>
            <button className="adm-primary" disabled={busy}>Lưu trạng thái</button>
        </form>}
        <div className="adm-actions adm-operation-block">
            {data.can_mark_paid && <button className="adm-primary" disabled={busy} type="button" onClick={() => {
                if (window.confirm('Xác nhận đã thu tiền COD cho đơn hàng này?')) mutate(`don-hang/${order.id}/thu-cod`, 'post');
            }}>Xác nhận đã thu COD</button>}
            {data.invoice_id ? <Link className="adm-neutral" to={`/admin/hoa-don?id=${data.invoice_id}`}>Xem hóa đơn</Link>
                : order.trang_thai !== 'CANCELLED' && <Link className="adm-neutral" to={`/admin/hoa-don?don=${order.id}`}>Tạo hóa đơn nháp</Link>}
        </div>
        <section className="adm-operation-block"><h3>Lịch sử trạng thái</h3>
            <Table headings={['Ngày', 'Trạng thái', 'Người xử lý', 'Ghi chú']} rows={history} render={row => [
                date(row.ngay_tao), orderStates[row.trang_thai], row.nguoi_thuc_hien ?? 'Hệ thống', row.ghi_chu ?? '—',
            ]} />
        </section>
    </>;
}

function InvoiceForm({ invoice, orderId, onSave, busy }) {
    return <form onSubmit={event => onSave(payload(event))}>
        <div className="adm-field-grid">
            {!invoice && <Field name="id_don_hang" label="ID đơn hàng" value={orderId} type="number" min="1" required />}
            <Field name="ten_nguoi_ban" label="Tên bên bán" value={invoice?.ten_nguoi_ban} required />
            <Field name="dia_chi_nguoi_ban" label="Địa chỉ bên bán" value={invoice?.dia_chi_nguoi_ban} required />
            <Field name="ma_so_thue_nguoi_ban" label="Mã số thuế bên bán" value={invoice?.ma_so_thue_nguoi_ban} />
            <Field name="ten_nguoi_mua" label="Tên bên mua" value={invoice?.ten_nguoi_mua} required={Boolean(invoice)} />
            <Field name="dia_chi_nguoi_mua" label="Địa chỉ bên mua" value={invoice?.dia_chi_nguoi_mua} />
            <Field name="email_nguoi_mua" label="Email bên mua" type="email" value={invoice?.email_nguoi_mua} />
            <Field name="ma_so_thue_nguoi_mua" label="Mã số thuế bên mua" value={invoice?.ma_so_thue_nguoi_mua} />
        </div>
        <button className="adm-primary" disabled={busy}>{invoice ? 'Lưu thông tin hóa đơn' : 'Tạo bản nháp'}</button>
    </form>;
}

function InvoiceDetails({ data, mutate, busy }) {
    const { invoice, order, items } = data;
    return <>
        <dl className="adm-summary">
            <div><dt>Hóa đơn</dt><dd>{invoice.so_hoa_don ?? `Nháp #${invoice.id}`}</dd></div>
            <div><dt>Đơn hàng</dt><dd><Link to={`/admin/don-hang?id=${order.id}`}>#{order.ma_don_hang}</Link></dd></div>
            <div><dt>Trạng thái</dt><dd>{invoiceStates[invoice.trang_thai]}</dd></div>
            <div><dt>Bên mua</dt><dd>{invoice.ten_nguoi_mua}</dd></div>
            <div><dt>Bên bán</dt><dd>{invoice.ten_nguoi_ban}</dd></div>
            <div><dt>Vận chuyển</dt><dd>{formatPrice(invoice.phi_van_chuyen_chua_thue)}</dd></div>
            <div><dt>Tổng thanh toán</dt><dd>{formatPrice(invoice.tong_thanh_toan)}</dd></div>
            {invoice.ngay_phat_hanh && <div><dt>Ngày phát hành</dt><dd>{date(invoice.ngay_phat_hanh)}</dd></div>}
            {invoice.ly_do_huy && <div><dt>Lý do hủy</dt><dd>{invoice.ly_do_huy}</dd></div>}
        </dl>
        <Table headings={['Sản phẩm', 'Quy cách', 'SL', 'Đơn giá', 'Thành tiền']} rows={items} render={row => [
            row.ten_san_pham, row.ten_bien_the, row.so_luong, formatPrice(row.don_gia_chua_thue), formatPrice(row.thanh_tien),
        ]} />
        {invoice.trang_thai === 'DRAFT' && <section className="adm-operation-block"><h3>Thông tin hóa đơn nháp</h3>
            <InvoiceForm key={invoice.id} invoice={invoice} busy={busy} onSave={body => mutate(`hoa-don/${invoice.id}`, 'patch', body)} />
            {data.can_issue ? <button className="adm-primary" type="button" disabled={busy} onClick={() => {
                if (window.confirm('Phát hành hóa đơn nội bộ này?')) mutate(`hoa-don/${invoice.id}/phat-hanh`, 'post');
            }}>Phát hành nội bộ</button> : <p>Hóa đơn có thể phát hành sau khi đơn đã giao và đã thanh toán.</p>}
        </section>}
        {invoice.trang_thai !== 'CANCELLED' && <form className="adm-operation-block" onSubmit={event => mutate(`hoa-don/${invoice.id}/huy`, 'post', payload(event))}>
            <div className="adm-field-grid"><Field name="ly_do_huy" label="Lý do hủy hóa đơn" required maxLength={1000} /></div>
            <button className="adm-warn" disabled={busy}>Hủy hóa đơn</button>
        </form>}
    </>;
}

export default function AdminOperations({ resource, request, expire }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const id = searchParams.get('id');
    const orderId = searchParams.get('don');
    const [creating, setCreating] = useState(Boolean(orderId));
    const [result, setResult] = useState(null);
    const [detail, setDetail] = useState(null);
    const [variants, setVariants] = useState([]);
    const [page, setPage] = useState(1);
    const [historyPage, setHistoryPage] = useState(1);
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState('');
    const [revision, setRevision] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    function handleError(error) {
        if ([401, 403].includes(error.response?.status)) expire();
        else setError(requestMessage(error));
    }
    useEffect(() => {
        const controller = new AbortController();
        request(resource, { params: { page, q: query || undefined, status: status || undefined }, signal: controller.signal })
            .then(data => { setResult(data); if (page > data.last_page) setPage(data.last_page); })
            .catch(error => { if (!controller.signal.aborted) handleError(error); });
        return () => controller.abort();
    }, [resource, page, query, status, revision]);
    useEffect(() => {
        setDetail(null);
        if (!id) return;
        const controller = new AbortController();
        request(`${resource}/${id}`, { params: { page: historyPage }, signal: controller.signal })
            .then(setDetail).catch(error => { if (!controller.signal.aborted) handleError(error); });
        return () => controller.abort();
    }, [resource, id, historyPage]);
    useEffect(() => {
        if (resource !== 'lo-hang' || !creating) return;
        const controller = new AbortController();
        async function loadVariants() {
            const rows = [];
            let page = 1;
            let last;
            do {
                const data = await request('bien-the', { params: { page, per_page: 100 }, signal: controller.signal });
                rows.push(...data.data);
                last = data.last_page;
                page++;
            } while (page <= last);
            if (!controller.signal.aborted) setVariants(rows);
        }
        loadVariants().catch(error => { if (!controller.signal.aborted) handleError(error); });
        return () => controller.abort();
    }, [resource, creating]);

    function open(record, page = 1) {
        setCreating(false);
        setHistoryPage(page);
        setSearchParams({ id: String(record) });
        setError('');
    }
    async function mutate(path, method, data, form) {
        setBusy(true); setError(''); setNotice('');
        try {
            const response = await request(path, { method, data });
            setRevision(value => value + 1);
            setNotice('Đã lưu thay đổi.');
            form?.reset();
            if (path === resource && method === 'post') {
                open((response.lot ?? response.invoice).id);
            } else if (resource === 'lo-hang') {
                setDetail(await request(`${resource}/${id}`, { params: { page: historyPage } }));
            } else {
                setDetail(response);
            }
        } catch (error) {
            handleError(error);
        } finally {
            setBusy(false);
        }
    }

    const statuses = resource === 'don-hang' ? orderStates : invoiceStates;
    const title = operations[resource].title.toLowerCase();
    const view = row => <button type="button" className="adm-neutral" onClick={() => open(row.id)}>Xem</button>;
    const listings = {
        'lo-hang': { headers: ['Mã lô', 'Biến thể', 'Hạn sử dụng', 'Đã nhập', 'Còn lại', 'Thao tác'], cells: row => [
            row.ma_lo, `${row.ten_san_pham} · ${row.ten_bien_the} (${row.ma_sku})`,
            `${date(row.han_su_dung)}${row.han_su_dung < day.format(new Date()) ? ' · Hết hạn' : ''}`, row.so_luong_ban_dau, row.so_luong_con_lai, view(row),
        ] },
        'don-hang': { headers: ['Mã đơn', 'Khách hàng', 'Trạng thái', 'Thanh toán', 'Tổng cộng', 'Thao tác'], cells: row => [
            row.ma_don_hang, row.ten_khach_hang, orderStates[row.trang_thai], paymentStates[row.trang_thai_thanh_toan], formatPrice(row.tong_tien), view(row),
        ] },
        'hoa-don': { headers: ['Số hóa đơn', 'Đơn hàng', 'Bên mua', 'Trạng thái', 'Tổng cộng', 'Thao tác'], cells: row => [
            row.so_hoa_don ?? `Nháp #${row.id}`, row.ma_don_hang, row.ten_nguoi_mua, invoiceStates[row.trang_thai], formatPrice(row.tong_thanh_toan), view(row),
        ] },
    };
    const listing = listings[resource];

    return <section className="adm-catalog">
        <div className="adm-heading"><h1>Quản lý {title}</h1>
            {resource !== 'don-hang' && <button className="adm-primary" type="button" onClick={() => {
                setError(''); setSearchParams({}); setCreating(true);
            }}><Icon name="plus" /> {resource === 'lo-hang' ? 'Nhập lô hàng' : 'Tạo hóa đơn nháp'}</button>}
        </div>
        <div className="adm-filters"><form role="search" onSubmit={event => { setQuery(payload(event).q?.trim() ?? ''); setPage(1); }}>
            <input name="q" type="search" aria-label={`Tìm ${title}`} placeholder={`Tìm ${title}…`} /><button className="adm-neutral">Tìm</button>
        </form>
            {resource !== 'lo-hang' && <select aria-label="Lọc trạng thái" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
                <option value="">Mọi trạng thái</option>{Object.entries(statuses).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>}
        </div>
        {error && <p className="adm-error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {(id || creating) && <section className="adm-card adm-editor">
            <div className="adm-heading"><h2>{creating ? resource === 'lo-hang' ? 'Nhập lô hàng' : 'Tạo hóa đơn nháp' : `Chi tiết ${title} #${id}`}</h2>
                <button className="adm-neutral" type="button" onClick={() => { setCreating(false); setSearchParams({}); setError(''); }}>Đóng</button>
            </div>
            {creating && resource === 'lo-hang' && <StockForm variants={variants} busy={busy} onSave={body => mutate(resource, 'post', body)} />}
            {creating && resource === 'hoa-don' && <InvoiceForm orderId={orderId} busy={busy} onSave={body => mutate(resource, 'post', body)} />}
            {id && !detail && !error && <p role="status">Đang tải chi tiết…</p>}
            {id && detail && resource === 'lo-hang' && <LotDetails data={detail} mutate={mutate} load={open} busy={busy} />}
            {id && detail && resource === 'don-hang' && <OrderDetails data={detail} mutate={mutate} busy={busy} />}
            {id && detail && resource === 'hoa-don' && <InvoiceDetails data={detail} mutate={mutate} busy={busy} />}
        </section>}
        {result ? <><Table headings={listing.headers} rows={result.data} render={listing.cells} empty="Không tìm thấy bản ghi." />
            <Pages result={result} onPage={setPage} /></> : !error && <p role="status">Đang tải dữ liệu…</p>}
    </section>;
}
