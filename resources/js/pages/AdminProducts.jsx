import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { requestMessage } from '../services/shop';
import { formatPrice, productUrl } from '../storefront/catalog';
import { StockForm } from './AdminOperations';
import { RecordForm } from './AdminRecordForm';

export function EditButton({ label, onClick, disabled }) {
    return <button type="button" title={label} aria-label={label} className="adm-neutral adm-icon-button"
        disabled={disabled} onClick={onClick}><Icon name="pencil" /></button>;
}

export function VisibilityButton({ active, name, onClick, disabled }) {
    const label = `${active ? 'Ẩn' : 'Hiện lại'} ${name}`;
    return <button type="button" title={label} aria-label={label} className="adm-neutral adm-icon-button"
        disabled={disabled} onClick={onClick}><Icon name={active ? 'eye' : 'eyeSlash'} /></button>;
}

function StockBadge({ variant }) {
    const amount = Number(variant.available_stock);
    const low = amount <= variant.nguong_ton_thap;
    return <span className={`adm-badge ${!amount ? 'is-empty' : low ? 'is-low' : 'is-on'}`}>
        {amount ? `${amount} ${variant.don_vi_tinh}${low ? ' · Sắp hết' : ''}` : 'Hết hàng'}
    </span>;
}

function PriceRange({ variants }) {
    const prices = variants.filter(item => item.dang_hoat_dong).map(item => Number(item.gia_ban_le));
    if (!prices.length) return '—';
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? formatPrice(min) : <>{formatPrice(min)} – {formatPrice(max)}</>;
}

export function ProductRows({ rows, onOpen, onToggle, busy }) {
    const [expanded, setExpanded] = useState(null);
    return <table className="adm-product-list">
        <thead><tr><th>Sản phẩm / SKU</th><th>Giá bán lẻ</th><th>Khả dụng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody>{rows.map(row => {
            const open = expanded === row.id;
            const active = row.variants.filter(item => item.dang_hoat_dong);
            const inStock = active.filter(item => item.available_stock > 0);
            const low = inStock.filter(item => item.available_stock <= item.nguong_ton_thap).length;
            return <Fragment key={row.id}>
                <tr>
                    <td><button className="adm-row-name adm-expand" aria-expanded={open} onClick={() => setExpanded(open ? null : row.id)}>
                        <Icon name="chevronRight" />
                        {row.image_url && <img src={row.image_url} loading="lazy" alt="" />}
                        <span><strong>{row.ten}</strong><small>{row.category_name} · {row.variants.length} biến thể</small></span>
                    </button></td>
                    <td><PriceRange variants={row.variants} /></td>
                    <td>{active.length ? <>{inStock.length}/{active.length} SKU
                        {low > 0 && <small className="adm-low-text">{low} sắp hết</small>}</> : 'Không có SKU đang bán'}</td>
                    <td><span className={row.dang_hoat_dong ? 'adm-badge is-on' : 'adm-badge'}>{row.dang_hoat_dong ? 'Hiển thị' : 'Đã ẩn'}</span></td>
                    <td><div className="adm-actions">
                        <EditButton label={`Sửa ${row.ten}`} disabled={busy} onClick={() => onOpen(row)} />
                        <VisibilityButton active={row.dang_hoat_dong} name={row.ten} disabled={busy} onClick={() => onToggle(row, 'san-pham')} />
                    </div></td>
                </tr>
                {open && row.variants.map(item => <tr className="adm-sku-row" key={item.id}>
                    <td><strong>{item.ten_bien_the}</strong><small>{item.ma_sku}</small></td>
                    <td>{formatPrice(item.gia_ban_le)}</td>
                    <td><StockBadge variant={item} /></td>
                    <td><span className={item.dang_hoat_dong ? 'adm-badge is-on' : 'adm-badge'}>{item.dang_hoat_dong ? 'Đã bật' : 'Đã ẩn'}</span></td>
                    <td><div className="adm-actions">
                        <EditButton label={`Sửa biến thể ${item.ma_sku}`} disabled={busy}
                            onClick={() => onOpen({ id: row.id, tab: 'variants', variantId: item.id })} />
                        <VisibilityButton active={item.dang_hoat_dong} name={`biến thể ${item.ma_sku}`} disabled={busy}
                            onClick={() => onToggle(item, 'bien-the')} />
                    </div></td>
                </tr>)}
                {open && <tr className="adm-sku-row"><td colSpan={5}><div className="adm-actions">
                    <button className="adm-neutral" onClick={() => onOpen({ id: row.id, tab: 'variants', add: true })}>+ Biến thể</button>
                    <button className="adm-neutral" onClick={() => onOpen({ id: row.id, tab: 'images' })}>Hình ảnh</button>
                    <button className="adm-neutral" onClick={() => onOpen({ id: row.id, tab: 'stock' })}>Kho hàng</button>
                </div></td></tr>}
            </Fragment>;
        })}</tbody>
    </table>;
}

function VariantList({ variants, images, edit, save }) {
    return <>
        <div className="adm-heading">
            <h2>Biến thể & giá</h2>
            <button className="adm-primary" onClick={() => edit({})}>+ Thêm biến thể</button>
        </div>
        {!variants.length && <p>Thêm quy cách đầu tiên để thiết lập giá bán và nhập kho.</p>}
        {variants.map(item => <div className="adm-variant" key={item.id}>
            <div className="adm-row-name">
                {item.id_anh_chinh && <img src={images.find(image => image.id === item.id_anh_chinh)?.url_hinh_anh} alt="" />}
                <span><strong>{item.ten_bien_the}</strong><small>{item.ma_sku} · {item.don_vi_tinh}</small></span>
            </div>
            <div>{formatPrice(item.gia_ban_le)}{item.gia_thung && <small>Thùng · {formatPrice(item.gia_thung)}</small>}</div>
            <StockBadge variant={item} />
            {!item.dang_hoat_dong && <span className="adm-badge">Đã ẩn</span>}
            <div className="adm-actions">
                <EditButton label={`Sửa biến thể ${item.ma_sku}`} onClick={() => edit(item)} />
                <VisibilityButton active={item.dang_hoat_dong} name={`biến thể ${item.ma_sku}`}
                    onClick={() => save(`bien-the/${item.id}`, 'patch', { dang_hoat_dong: !item.dang_hoat_dong })} />
            </div>
        </div>)}
    </>;
}

function Gallery({ product, edit, save }) {
    const { images, id } = product;
    const [warning, setWarning] = useState('');
    function upload(event) {
        const files = [...event.target.files];
        event.target.value = '';
        if (!files.length) return;
        if (files.length > 6 || files.some(file => file.size > 5 * 1024 * 1024)) {
            setWarning('Chọn tối đa 6 ảnh, mỗi ảnh tối đa 5 MB.');
            return;
        }
        setWarning('');
        const body = new FormData();
        files.forEach(file => body.append('images[]', file));
        save(`san-pham/${id}/tai-anh`, 'post', body);
    }
    function move(from, to) {
        if (from === to || from < 0 || from >= images.length) return;
        const ids = images.map(image => image.id);
        ids.splice(to, 0, ids.splice(from, 1)[0]);
        save(`san-pham/${id}/thu-tu-anh`, 'patch', { ids });
    }
    return <>
        <div className="adm-heading"><h2>Hình ảnh</h2>
            <button className="adm-neutral" onClick={() => edit({ la_anh_chinh: !images.length, van_ban_thay_the: product.ten })}>Thêm bằng URL</button>
        </div>
        <label className="adm-upload">Tải tối đa 6 ảnh JPEG, PNG hoặc WebP mỗi lần · 5 MB/ảnh
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={upload} />
        </label>
        {warning && <p className="adm-error" role="alert">{warning}</p>}
        <p>Kéo thả để sắp xếp. Chọn “Ảnh chính cho biến thể” để gán ảnh cho từng SKU. Biến thể chưa gán ảnh dùng ảnh chính của sản phẩm.</p>
        <div className="adm-gallery">{images.map((image, index) => {
            const path = `hinh-anh/${image.id}`;
            const assigned = product.variants.filter(item => item.id_anh_chinh === image.id);
            return <article className="adm-card" key={image.id} draggable
                onDragStart={event => event.dataTransfer.setData('application/x-image-id', String(image.id))}
                onDragOver={event => event.preventDefault()} onDrop={event => {
                    event.preventDefault();
                    move(images.findIndex(item => String(item.id) === event.dataTransfer.getData('application/x-image-id')), index);
                }}>
                <img draggable={false} src={image.url_hinh_anh} alt={image.van_ban_thay_the ?? product.ten} />
                <div className="adm-actions">
                    <button className="adm-neutral" aria-label="Đưa ảnh về trước" disabled={!index} onClick={() => move(index, index - 1)}>←</button>
                    <button className="adm-neutral" aria-label="Đưa ảnh ra sau" disabled={index === images.length - 1} onClick={() => move(index, index + 1)}>→</button>
                    {image.la_anh_chinh ? <span className="adm-badge is-on">Ảnh chính</span>
                        : <button className="adm-neutral" title="Đặt làm ảnh chính của sản phẩm" onClick={() => save(path, 'patch', { la_anh_chinh: true })}>Đặt chính</button>}
                </div>
                {product.variants.length > 0 && <details className="adm-image-skus">
                    <summary>Ảnh chính cho biến thể</summary>
                    {product.variants.map(item => <label key={item.id}>
                        <input type="checkbox" checked={item.id_anh_chinh === image.id}
                            onChange={event => save(`bien-the/${item.id}`, 'patch', { id_anh_chinh: event.target.checked ? image.id : null })} />
                        <span>{item.ten_bien_the} · {item.ma_sku}{!item.dang_hoat_dong && ' (đã ẩn)'}</span>
                    </label>)}
                </details>}
                {assigned.length > 0 && <div className="adm-assigned">{assigned.map(item => <span className="adm-badge is-on" key={item.id}>{item.ma_sku}</span>)}</div>}
                <div className="adm-actions">
                    <EditButton label={`Sửa ảnh ${index + 1}`} onClick={() => edit(image)} />
                    <button className="adm-warn" onClick={() => {
                        const note = assigned.length ? ` ${assigned.length} biến thể sẽ dùng lại ảnh mặc định.` : '';
                        if (window.confirm('Gỡ ảnh này khỏi sản phẩm?' + note)) save(path, 'delete');
                    }}>Gỡ ảnh</button>
                </div>
            </article>;
        })}</div>
    </>;
}

function Inventory({ product, edit }) {
    return <>
        <div className="adm-heading"><h2>Kho hàng</h2></div>
        {!product.variants.length ? <p>Hãy tạo biến thể trước khi nhập lô.</p>
            : <p>Tồn khả dụng chỉ tính các lô còn hạn và không vượt quá tồn ghi sổ. Số lượng tính theo đơn vị của từng SKU.</p>}
        {product.variants.map(variant => {
            const lots = product.lots.filter(lot => lot.id_bien_the === variant.id);
            return <section className="adm-operation-block" key={variant.id}>
                <div className="adm-heading">
                    <div><strong>{variant.ten_bien_the} · {variant.ma_sku}</strong>
                        <div>Tồn ghi sổ {variant.so_luong_ton} · Khả dụng <StockBadge variant={variant} /></div>
                    </div>
                    <button className="adm-neutral" onClick={() => edit(variant)}>+ Nhập lô</button>
                </div>
                {lots.map(lot => <div className="adm-lot" key={lot.id}>
                    <Link to={`/admin/lo-hang?id=${lot.id}`}>{lot.ma_lo}</Link>
                    <span>Còn {lot.so_luong_con_lai} {variant.don_vi_tinh}</span>
                    <span>HSD {lot.han_su_dung.split('-').reverse().join('/')}</span>
                    {lot.han_su_dung < product.today ? <span className="adm-badge is-empty">Hết hạn</span>
                        : Date.parse(lot.han_su_dung) - Date.parse(product.today) < 30 * 86400000 && <span className="adm-badge is-low">Sắp hết hạn</span>}
                </div>)}
                {!lots.length && <small>Không có lô còn hàng.</small>}
            </section>;
        })}
    </>;
}

const tabs = { general: 'Thông tin chung', variants: 'Biến thể & giá', images: 'Hình ảnh', stock: 'Kho hàng' };

export function ProductEditor({ initial, categories, request, expire, onClose }) {
    const [id, setId] = useState(initial.id);
    const [product, setProduct] = useState(null);
    const [tab, setTab] = useState(initial.tab ?? 'general');
    const [editing, setEditing] = useState(initial.add ? {} : null);
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const [dirty, setDirty] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    function showError(reason) {
        if ([401, 403].includes(reason.response?.status)) expire();
        else setError(requestMessage(reason));
    }

    useEffect(() => {
        window.scrollTo(0, 0);
        if (!id) return;
        const controller = new AbortController();
        request(`san-pham/${id}`, { signal: controller.signal }).then(data => {
            if (controller.signal.aborted) return;
            setProduct(data);
            if (!revision && initial.variantId) setEditing(data.variants.find(item => item.id === initial.variantId));
        }).catch(reason => { if (!controller.signal.aborted) showError(reason); });
        return () => controller.abort();
    }, [id, revision]);

    function leave(next) {
        if (dirty && !window.confirm('Bỏ các thay đổi chưa lưu?')) return;
        setDirty(false);
        setError('');
        setNotice('');
        setEditing(null);
        if (next) setTab(next);
        else onClose();
    }

    async function save(path, method, data) {
        setBusy(true);
        setError('');
        setNotice('');
        try {
            const response = await request(path, { method, data });
            if (tab === 'images' && path.startsWith('bien-the/')) {
                setProduct(current => ({
                    ...current,
                    variants: current.variants.map(item => item.id === response.id ? { ...item, id_anh_chinh: response.id_anh_chinh } : item),
                }));
                setNotice('Đã cập nhật ảnh chính của biến thể.');
                return;
            }
            if (!id) {
                setId(response.id);
                setTab('variants');
                setEditing({});
            } else {
                setEditing(null);
            }
            setProduct(null);
            setDirty(false);
            setNotice(!id && !response.dang_hoat_dong ? 'Đã tạo sản phẩm ẩn. Bật hiển thị khi đã sẵn sàng.' : 'Đã lưu thay đổi.');
            setRevision(value => value + 1);
        } catch (reason) {
            showError(reason);
        } finally {
            setBusy(false);
        }
    }

    const child = tab === 'variants' ? 'bien-the' : 'hinh-anh';
    const loading = id && !product;
    const edit = item => { setEditing(item); setError(''); setNotice(''); };
    return <section className="adm-catalog">
        <div className="adm-heading">
            <button className="adm-neutral" disabled={busy} onClick={() => leave()}><Icon name="arrowLeft" /> Danh sách</button>
            {product?.dang_hoat_dong && <Link to={productUrl(product.duong_dan)} target="_blank" rel="noreferrer">Xem trên cửa hàng ↗</Link>}
        </div>
        <div className="adm-heading">
            <h1>{id ? product?.ten ?? 'Sản phẩm' : 'Sản phẩm mới'}</h1>
            {product && <span className={product.dang_hoat_dong ? 'adm-badge is-on' : 'adm-badge'}>{product.dang_hoat_dong ? 'Đang hiển thị' : 'Đã ẩn'}</span>}
        </div>
        <fieldset disabled={busy} className="adm-product-editor">
            <div className="adm-tabs">{Object.entries(tabs).map(([key, label]) =>
                <button key={key} disabled={!id && key !== 'general'} aria-pressed={key === tab} onClick={() => { if (tab !== key) leave(key); }}>
                    {label}{product && ['variants', 'images'].includes(key) && <small>{product[key].length}</small>}
                </button>)}</div>
            {!id && <p>Lưu thông tin chung trước để thêm biến thể, hình ảnh và lô hàng. Sản phẩm mới mặc định được ẩn.</p>}
            {notice && <p className="adm-success" role="status">{notice}</p>}
            {loading ? error ? <><p role="alert" className="adm-error">{error}</p>
                <button className="adm-neutral" onClick={() => { setError(''); setRevision(value => value + 1); }}>Tải lại</button></> : <p role="status">Đang tải sản phẩm…</p>
                : tab === 'general' ? <RecordForm key="general" resource="san-pham" categories={categories} record={product ?? { dang_hoat_dong: false }}
                    busy={busy} error={error} onDirty={() => setDirty(true)}
                    onSubmit={data => save(id ? `san-pham/${id}` : 'san-pham', id ? 'patch' : 'post', data)} />
                : editing && tab !== 'stock' ? <RecordForm key={child} resource={child} record={editing} productId={id} images={product.images} onClose={() => leave(tab)}
                    busy={busy} error={error} onDirty={() => setDirty(true)}
                    onSubmit={data => save(editing.id ? `${child}/${editing.id}` : child, editing.id ? 'patch' : 'post', data)} />
                : <div className="adm-editor adm-card">
                    {error && <p role="alert" className="adm-error">{error}</p>}
                    {tab === 'variants' && <VariantList variants={product.variants} images={product.images} edit={edit} save={save} />}
                    {tab === 'images' && <Gallery product={product} edit={edit} save={save} />}
                    {tab === 'stock' && (editing ? <div onChange={() => setDirty(true)}>
                        <div className="adm-heading"><h2>Nhập lô hàng</h2><button className="adm-neutral" onClick={() => leave(tab)}>Đóng</button></div>
                        <StockForm variants={product.variants} variantId={editing.id} busy={busy} onSave={body => save('lo-hang', 'post', body)} />
                    </div> : <Inventory product={product} edit={edit} />)}
                </div>}
        </fieldset>
    </section>;
}
