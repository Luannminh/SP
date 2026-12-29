import { useState } from 'react';
import { normalize } from '../storefront/catalog';

export const configurations = {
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

export function RecordForm({ resource, config = configurations[resource], record, categories, products, onSubmit, onClose, busy, error, productId, images, onDirty }) {
    const [slug, setSlug] = useState(record.duong_dan ?? '');
    const [manualSlug, setManualSlug] = useState(Boolean(record.id));
    return <div className="adm-editor adm-card">
        <div className="adm-heading"><h2>{record.id ? 'Cập nhật' : 'Thêm'} {config.singular}</h2>{onClose && <button type="button" className="adm-neutral" disabled={busy} onClick={onClose}>Đóng</button>}</div>
        <form onChange={onDirty} onSubmit={event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const data = {};
            for (const [key, , type] of config.fields) {
                if ((record.id || productId) && key === 'id_san_pham') continue;
                const value = form.get(key);
                if (type === 'check') data[key] = value === 'on';
                else if (value !== '' || record[key] != null) data[key] = value === '' ? null : value;
            }
            if (productId && !record.id) data.id_san_pham = productId;
            if (form.has('id_anh_chinh')) data.id_anh_chinh = form.get('id_anh_chinh') || null;
            onSubmit(data);
        }}>
            <div className="adm-field-grid">
                {config.fields.map(([key, label, type, required]) => {
                    const value = record[key] ?? '';
                    if ((record.id || productId) && key === 'id_san_pham') return null;
                    if (key === 'ten' && resource === 'san-pham') return <label key={key}>{label}
                        <input required name={key} defaultValue={value} maxLength={255} onChange={event => {
                            if (!manualSlug) setSlug(normalize(event.target.value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
                        }} />
                    </label>;
                    if (key === 'duong_dan' && resource === 'san-pham') return <label key={key}>{label}
                        <input required name={key} pattern="[a-zA-Z0-9_\-]+" value={slug} maxLength={255}
                            onChange={event => { setSlug(event.target.value); setManualSlug(Boolean(event.target.value)); }} />
                    </label>;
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
            {resource === 'bien-the' && images?.length > 0 && <fieldset className="adm-photo-picker">
                <legend>Ảnh chính của biến thể</legend>
                <label><input type="radio" name="id_anh_chinh" value="" defaultChecked={!record.id_anh_chinh} />Theo sản phẩm</label>
                {images.map((image, index) => <label key={image.id}>
                    <input type="radio" name="id_anh_chinh" value={image.id} defaultChecked={image.id === record.id_anh_chinh} />
                    <img src={image.url_hinh_anh} alt={`Ảnh ${index + 1} · ${image.van_ban_thay_the || 'Sản phẩm'}`} />
                </label>)}
            </fieldset>}
            {error && <p className="adm-error" role="alert">{error}</p>}
            <button className="adm-primary" type="submit" disabled={busy}>{busy ? 'Đang lưu…' : resource === 'san-pham' && !record.id ? 'Lưu và thêm biến thể' : 'Lưu thay đổi'}</button>
        </form>
    </div>;
}
