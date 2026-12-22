import { useEffect, useState } from 'react';
import { Link, Navigate, useMatch, useNavigate } from 'react-router-dom';
import api from '../services/api';
import Icon from '../components/Icon';
import publishHeight from '../components/publishHeight';
import { requestMessage } from '../services/shop';
import { formatPrice } from '../storefront/catalog';
import AdminOperations, { operations } from './AdminOperations';
import '../../css/admin.css';

const configurations = {
    'san-pham': {
        title: 'Sản phẩm', singular: 'sản phẩm', icon: 'boxSeam', name: 'ten', parent: 'id_danh_muc',
        fields: [['id_danh_muc', 'Danh mục', 'category', true], ['ten', 'Tên sản phẩm', 'text', true], ['duong_dan', 'Đường dẫn', 'text', true],
            ['thuong_hieu', 'Thương hiệu', 'text'], ['mo_ta_ngan', 'Mô tả ngắn', 'area'], ['mo_ta', 'Mô tả', 'area'], ['thanh_phan', 'Thành phần', 'area'],
            ['huong_dan_su_dung', 'Hướng dẫn sử dụng', 'area'], ['noi_bat', 'Nổi bật', 'check'], ['dang_hoat_dong', 'Hiển thị', 'check']],
    },
    'danh-muc': {
        title: 'Danh mục', singular: 'danh mục', icon: 'grid', name: 'ten', parent: 'id_danh_muc_cha',
        fields: [['ten', 'Tên danh mục', 'text', true], ['duong_dan', 'Đường dẫn', 'text', true], ['id_danh_muc_cha', 'Danh mục cha', 'category'],
            ['mo_ta', 'Mô tả', 'area'], ['url_hinh_anh', 'URL ảnh', 'text'], ['thu_tu', 'Thứ tự', 'number'], ['dang_hoat_dong', 'Hiển thị', 'check']],
    },
    'bien-the': {
        title: 'Biến thể', singular: 'biến thể', icon: 'layers', name: 'ten_bien_the', parent: 'id_san_pham',
        fields: [['id_san_pham', 'Sản phẩm', 'product', true], ['ten_bien_the', 'Tên biến thể', 'text', true], ['ma_sku', 'Mã SKU', 'text', true],
            ['don_vi_tinh', 'Đơn vị tính', 'text', true], ['gia_ban_le', 'Giá bán lẻ', 'number', true], ['gia_khuyen_mai', 'Giá khuyến mãi', 'number'],
            ['gia_ban_le_chua_vat', 'Giá bán lẻ chưa VAT', 'number'], ['gia_thung', 'Giá thùng', 'number'], ['quy_cach_dong_goi', 'Quy cách đóng gói', 'text'],
            ['so_luong_dong_goi', 'Số lượng đóng gói', 'number'], ['nguong_ton_thap', 'Ngưỡng tồn thấp', 'number'], ['huong_vi', 'Hương vị', 'text'],
            ['khoi_luong_gram', 'Khối lượng (g)', 'number'], ['the_tich_ml', 'Thể tích (ml)', 'number'], ['dang_hoat_dong', 'Hiển thị', 'check']],
    },
    'hinh-anh': {
        title: 'Ảnh sản phẩm', singular: 'ảnh sản phẩm', icon: 'image', name: 'url_hinh_anh', parent: 'id_san_pham',
        fields: [['id_san_pham', 'Sản phẩm', 'product', true], ['url_hinh_anh', 'URL ảnh', 'text', true],
            ['van_ban_thay_the', 'Văn bản thay thế', 'text'], ['thu_tu', 'Thứ tự', 'number'], ['la_anh_chinh', 'Ảnh chính', 'check']],
    },
};

const tokenKey = 'dtnest.admin.token';
const topBarRef = publishHeight('--adm-top-height');
const navBarRef = publishHeight('--adm-nav-height');

function adminRequest(token, path, options = {}) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return api.request({ url: `/admin/${path}`, ...options, headers }).then(response => response.data);
}

function AdminBrand() {
    return <Link className="adm-brand" to="/" aria-label="DT Group, trang chủ"><img src="/image/icon/logo_1.png" alt="" /><strong>DT GROUP<small>Tinh hoa yến Việt</small></strong></Link>;
}

function AdminLogin({ onLogin }) {
    const [visible, setVisible] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    async function submit(event) {
        event.preventDefault();
        setError('');
        setBusy(true);
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
            const session = await adminRequest(null, 'login', { method: 'post', data });
            onLogin(session);
        } catch (error) {
            setError(requestMessage(error));
        } finally {
            setBusy(false);
        }
    }
    return <main className="adm-login">
        <form className="adm-login-card" onSubmit={submit}>
            <AdminBrand />
            <h1>Đăng nhập quản trị</h1>
            <label>Tên đăng nhập<input name="username" autoComplete="username" placeholder="Nhập tên đăng nhập" required /></label>
            <label htmlFor="admin-password">Mật khẩu</label>
            <div className="adm-password"><input id="admin-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Nhập mật khẩu" required /><button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? 'Ẩn' : 'Hiện'}</button></div>
            {error && <p className="adm-error" role="alert">{error}</p>}
            <button className="adm-primary" type="submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
        </form>
    </main>;
}

function RecordForm({ config, resource, record, categories, products, onSubmit, onClose, busy, error }) {
    return <div className="adm-editor adm-card">
        <div className="adm-heading"><h2>{record.id ? 'Cập nhật' : 'Thêm'} {config.singular}</h2><button type="button" className="adm-neutral" onClick={onClose}>Đóng</button></div>
        <form onSubmit={event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const data = {};
            for (const [key, , type] of config.fields) {
                if (record.id && key === 'id_san_pham') continue;
                const value = form.get(key);
                if (type === 'check') data[key] = value === 'on';
                else if (value !== '' || record[key] != null) data[key] = value === '' ? null : value;
            }
            onSubmit(data);
        }}>
            <div className="adm-field-grid">
                {config.fields.map(([key, label, type, required]) => {
                    const value = record[key] ?? '';
                    if (record.id && key === 'id_san_pham') return null;
                    if (type === 'check') return <label key={key} className="adm-check"><input type="checkbox" name={key} defaultChecked={record[key] ?? key === 'dang_hoat_dong'} /> {label}</label>;
                    if (type === 'category' || type === 'product') {
                        const options = type === 'category' ? categories : products;
                        return <label key={key}>{label}<select name={key} required={required} defaultValue={value}>
                            <option value="">{key === 'id_danh_muc_cha' ? 'Danh mục gốc' : 'Chọn'}</option>
                            {options.filter(option => resource !== 'danh-muc' || option.id !== record.id).map(option => <option key={option.id} value={option.id}>{option.ten} #{option.id}</option>)}
                        </select></label>;
                    }
                    return <label className={type === 'area' ? 'adm-wide' : ''} key={key}>{label}
                        {type === 'area' ? <textarea name={key} rows={3} defaultValue={value} /> : <input type={type} min={type === 'number' ? 0 : undefined}
                            step={type === 'number' ? 'any' : undefined} required={required} name={key} defaultValue={value} />}
                    </label>;
                })}
            </div>
            {error && <p className="adm-error" role="alert">{error}</p>}
            <button className="adm-primary" type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
        </form>
    </div>;
}

function AdminCatalog({ token, resource, expire }) {
    const config = configurations[resource];
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [active, setActive] = useState('');
    const [parent, setParent] = useState('');
    const [result, setResult] = useState(null);
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [editor, setEditor] = useState(null);
    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');
    const [busy, setBusy] = useState(false);
    const [version, setVersion] = useState(0);
    const [notice, setNotice] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        const params = { page, per_page: 10, q: query || undefined, active: active || undefined, [config.parent]: parent || undefined };
        adminRequest(token, resource, { params, signal: controller.signal }).then(data => {
            if (controller.signal.aborted) return;
            setResult(data);
            if (page > data.last_page) setPage(data.last_page);
        }).catch(error => {
            if (controller.signal.aborted) return;
            if ([401, 403].includes(error.response?.status)) expire();
            else setError(requestMessage(error));
        });
        return () => controller.abort();
    }, [token, resource, page, query, active, parent, version]);

    useEffect(() => {
        const controller = new AbortController();
        async function options(type) {
            const rows = [];
            let page = 1;
            let last;
            do {
                const data = await adminRequest(token, type, { params: { page, per_page: 100 }, signal: controller.signal });
                rows.push(...data.data);
                last = data.last_page;
                page++;
            } while (page <= last);
            return rows;
        }
        (resource === 'bien-the' || resource === 'hinh-anh' ? options('san-pham').then(setProducts) : options('danh-muc').then(setCategories))
            .catch(error => { if (!controller.signal.aborted) setError(requestMessage(error)); });
        return () => controller.abort();
    }, [token, resource, version]);

    async function mutate(path, method, data, success, editing = false) {
        setBusy(true);
        setError('');
        setFormError('');
        setNotice('');
        try {
            await adminRequest(token, path, { method, data });
            setVersion(value => value + 1);
            setNotice(success);
            if (editing) setEditor(null);
        } catch (error) {
            if ([401, 403].includes(error.response?.status)) expire();
            else (editing ? setFormError : setError)(requestMessage(error));
        } finally {
            setBusy(false);
        }
    }

    const hasPrice = resource === 'bien-the' || resource === 'san-pham';
    const parentOptions = resource === 'bien-the' || resource === 'hinh-anh' ? products : categories;
    const parentName = row => row.category_name ?? parentOptions.find(option => option.id === row[config.parent])?.ten ?? '—';
    return <section className="adm-catalog">
        <div className="adm-heading"><h1>Quản lý {config.singular}</h1><button className="adm-primary" onClick={() => { setEditor({}); setFormError(''); }} type="button"><Icon name="plus" /> Thêm {config.singular}</button></div>
        <div className="adm-filters">
            <form role="search" onSubmit={event => { event.preventDefault(); setPage(1); setQuery(search.trim()); }}>
                <input type="search" aria-label={`Tìm kiếm ${config.singular}`} placeholder={`Tìm kiếm ${config.singular}…`} value={search} onChange={event => setSearch(event.target.value)} />
                <button type="submit" className="adm-neutral">Tìm</button>
            </form>
            <select aria-label="Lọc theo nhóm" value={parent} onChange={event => { setParent(event.target.value); setPage(1); }}>
                <option value="">Tất cả {resource === 'bien-the' || resource === 'hinh-anh' ? 'sản phẩm' : 'danh mục'}</option>
                {parentOptions.map(option => <option key={option.id} value={option.id}>{option.ten}</option>)}
            </select>
            {resource !== 'hinh-anh' && <select aria-label="Lọc trạng thái" value={active} onChange={event => { setActive(event.target.value); setPage(1); }}>
                <option value="">Mọi trạng thái</option><option value="1">Đang hiển thị</option><option value="0">Đã ẩn</option>
            </select>}
        </div>
        {error && <p className="adm-error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {editor && <RecordForm key={editor.id ?? 'new'} config={config} resource={resource} record={editor} categories={categories} products={products}
            busy={busy} error={formError} onClose={() => setEditor(null)} onSubmit={data => mutate(editor.id ? `${resource}/${editor.id}` : resource, editor.id ? 'patch' : 'post', data, 'Đã lưu thay đổi.', true)} />}
        {!result && !error && <p role="status">Đang tải dữ liệu…</p>}
        {result && <>
            <div className="adm-card adm-table">
                <table><thead><tr><th scope="col">{config.title}</th><th scope="col">{resource === 'bien-the' || resource === 'hinh-anh' ? 'Sản phẩm' : 'Danh mục'}</th>
                    {hasPrice && <th scope="col">Giá bán</th>}<th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
                    <tbody>{result.data.map(row => <tr key={row.id}>
                        <td><div className="adm-row-name">
                            {(row.image_url || row.url_hinh_anh) && <img src={row.image_url || row.url_hinh_anh} alt="" loading="lazy" />}
                            <div><strong>{resource === 'hinh-anh' ? row.van_ban_thay_the || `Ảnh #${row.id}` : row[config.name]}</strong>
                                {row.ma_sku && <small>{row.ma_sku} · Tồn {row.so_luong_ton}</small>}</div>
                        </div></td>
                        <td>{parentName(row)}</td>
                        {hasPrice && <td>{formatPrice(row.price ?? row.gia_ban_le)}</td>}
                        <td><span className={`adm-badge ${(row.dang_hoat_dong ?? row.la_anh_chinh) ? 'is-on' : ''}`}>{resource === 'hinh-anh' ? (row.la_anh_chinh ? 'Ảnh chính' : 'Ảnh phụ') : (row.dang_hoat_dong ? 'Hiển thị' : 'Đã ẩn')}</span></td>
                        <td><div className="adm-actions">
                            <button type="button" className="adm-neutral" onClick={() => { setEditor(row); setFormError(''); }}>Sửa</button>
                            {resource === 'hinh-anh'
                                ? <button type="button" className="adm-warn" disabled={busy} onClick={() => {
                                    if (window.confirm('Xóa bản ghi ảnh này?')) mutate(`${resource}/${row.id}`, 'delete', null, 'Đã xóa ảnh.');
                                }}>Xóa</button>
                                : <button type="button" className="adm-warn" disabled={busy} onClick={() => mutate(`${resource}/${row.id}`, 'patch', { dang_hoat_dong: !row.dang_hoat_dong }, row.dang_hoat_dong ? 'Đã ẩn bản ghi.' : 'Đã hiện bản ghi.')}>{row.dang_hoat_dong ? 'Ẩn' : 'Hiện lại'}</button>}
                        </div></td>
                    </tr>)}</tbody></table>
                {result.data.length === 0 && <p className="adm-table-caption">Không tìm thấy bản ghi.</p>}
                <p className="adm-table-caption">Hiển thị {result.from ?? 0}–{result.to ?? 0} / {result.total} bản ghi</p>
            </div>
            {result.last_page > 1 && <nav className="adm-pagination" aria-label="Phân trang quản trị">
                <button type="button" className="adm-neutral" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button><span aria-live="polite">{page} / {result.last_page}</span>
                <button type="button" className="adm-neutral" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Sau</button>
            </nav>}
        </>}
    </section>;
}

export default function Admin() {
    const navigate = useNavigate();
    const route = useMatch('/admin/:page');
    const page = route?.params.page;
    const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey));
    const [admin, setAdmin] = useState(null);
    const [error, setError] = useState('');

    function expire() {
        sessionStorage.removeItem(tokenKey);
        setToken(null);
        setAdmin(null);
    }

    useEffect(() => {
        if (!token) return;
        const controller = new AbortController();
        adminRequest(token, 'me', { signal: controller.signal }).then(setAdmin).catch(error => {
            if (controller.signal.aborted) return;
            if ([401, 403].includes(error.response?.status)) expire();
            else setError(requestMessage(error));
        });
        return () => controller.abort();
    }, [token]);

    if (!token) {
        if (page !== 'dang-nhap') return <Navigate to="/admin/dang-nhap" replace />;
        return <AdminLogin onLogin={session => {
            sessionStorage.setItem(tokenKey, session.token);
            setAdmin(session.admin);
            setToken(session.token);
            navigate('/admin/san-pham', { replace: true });
        }} />;
    }
    if (!configurations[page] && !operations[page]) return <Navigate to="/admin/san-pham" replace />;

    return <div className="adm-shell">
        <header className="adm-top" ref={topBarRef}><AdminBrand /><div><strong>{admin?.ho_ten ?? 'Admin'}</strong><button type="button" className="adm-neutral" onClick={async () => {
            try {
                await adminRequest(token, 'logout', { method: 'post' });
                expire();
            } catch (error) {
                if ([401, 403].includes(error.response?.status)) expire();
                else setError(requestMessage(error));
            }
        }}>Đăng xuất</button></div></header>
        <nav className="adm-sidebar" aria-label="Quản lý cửa hàng" ref={navBarRef}>
            {Object.entries({ ...configurations, ...operations }).map(([key, item]) => <Link key={key} to={`/admin/${key}`} aria-current={page === key ? 'page' : undefined}><Icon name={item.icon} />{item.title}</Link>)}
        </nav>
        <main className="adm-main">
            {error && <p className="adm-error" role="alert">{error}</p>}
            {!admin ? <p role="status">Đang kiểm tra phiên đăng nhập…</p> : operations[page]
                ? <AdminOperations key={page} resource={page} request={(path, options) => adminRequest(token, path, options)} expire={expire} />
                : <AdminCatalog key={page} token={token} resource={page} expire={expire} />}
        </main>
    </div>;
}
