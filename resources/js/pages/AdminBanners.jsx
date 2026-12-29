import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { requestMessage } from '../services/shop';
import { EditButton, VisibilityButton } from './AdminProducts';

function BannerForm({ banner, categories, busy, onCancel, onSave, error }) {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(banner.image);
    const [title, setTitle] = useState(banner.title ?? '');
    const [description, setDescription] = useState(banner.description ?? '');
    const [button, setButton] = useState(banner.button ?? '');
    const [artwork, setArtwork] = useState(Boolean(banner.artwork));

    useEffect(() => {
        if (!file) {
            setPreview(banner.image);
            return;
        }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file, banner.image]);

    function submit(event) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (!file) data.delete('image');
        if (banner.id) data.set('_method', 'PATCH');
        data.set('active', data.has('active') ? '1' : '0');
        data.set('description', description);
        if (!button.trim()) data.set('category_id', '');
        onSave(data);
    }

    return <form className="adm-card adm-editor" onSubmit={submit}>
        <div className="adm-heading">
            <h2>{banner.id ? 'Chỉnh sửa banner' : 'Thêm banner'}</h2>
            <button type="button" className="adm-neutral" disabled={busy} onClick={onCancel}>Hủy</button>
        </div>
        <fieldset disabled={busy}>
            <div className="adm-banner-preview" aria-label="Xem trước banner">
                <div className={artwork ? 'is-artwork' : 'is-feature'}>
                    {!artwork && <div><strong>{title || 'Tiêu đề banner'}</strong><p>{description}</p></div>}
                    {preview ? <img src={preview} alt="Ảnh xem trước" /> : <span><Icon name="image" /> Chọn ảnh để xem trước</span>}
                    {button.trim() && <b>{button} →</b>}
                </div>
            </div>
            <div className="adm-field-grid">
                <label>Tiêu đề<input name="title" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
                <label>Bố cục<select name="artwork" value={artwork ? '1' : '0'} onChange={e => setArtwork(e.target.value === '1')}>
                    <option value="1">Ảnh toàn chiều rộng</option>
                    <option value="0">Nội dung bên trái, ảnh bên phải</option>
                </select></label>
                {!artwork && <label className="adm-wide">Mô tả<textarea rows={2} maxLength={255} value={description} onChange={e => setDescription(e.target.value)} /></label>}
                <label className="adm-wide">{banner.id ? 'Thay ảnh' : 'Ảnh banner'}
                    <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required={!banner.id}
                        onChange={event => {
                            const next = event.target.files[0];
                            event.target.setCustomValidity(next?.size > 5 * 1024 * 1024 ? 'Ảnh tối đa 5 MB.' : '');
                            setFile(next);
                        }} />
                    <small>JPEG, PNG hoặc WebP · Tối đa 5 MB · Gợi ý {artwork ? '2164 × 727' : '1082 × 727'} px</small>
                </label>
                <label className="adm-wide">Văn bản thay thế cho ảnh<input name="alt" maxLength={255} defaultValue={banner.alt ?? ''} placeholder="Để trống để dùng tiêu đề" /></label>
                <label>Nội dung nút<input name="button" maxLength={40} value={button} onChange={e => setButton(e.target.value)} placeholder="Để trống để ẩn nút" /></label>
                <label>Liên kết đến<select name="category_id" defaultValue={banner.category_id ?? ''} disabled={!button.trim()}>
                    <option value="">Tất cả sản phẩm</option>
                    {categories.map(category => <option key={category.id} value={category.id}>{category.ten}</option>)}
                </select></label>
                <label className="adm-check adm-wide"><input name="active" type="checkbox" defaultChecked={Boolean(banner.active)} /> Hiển thị trên trang chủ</label>
            </div>
            {error && <p role="alert" className="adm-error">{error}</p>}
            <button className="adm-primary" type="submit">{busy ? 'Đang lưu…' : 'Lưu banner'}</button>
        </fieldset>
    </form>;
}

export default function AdminBanners({ request, expire }) {
    const [result, setResult] = useState(null);
    const [editor, setEditor] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [revision, setRevision] = useState(0);

    function failure(reason) {
        if ([401, 403].includes(reason.response?.status)) expire();
        else setError(requestMessage(reason));
    }

    useEffect(() => {
        const controller = new AbortController();
        setError('');
        request('banner', { signal: controller.signal }).then(setResult)
            .catch(reason => { if (!controller.signal.aborted) failure(reason); });
        return () => controller.abort();
    }, [revision]);

    function edit(row) {
        setNotice('');
        setError('');
        setEditor(row);
        window.scrollTo(0, 0);
    }

    async function mutate(path, method, data, message) {
        setBusy(true);
        setError('');
        setNotice('');
        try {
            await request(path, { method, data });
            setEditor(null);
            setResult(null);
            setNotice(message);
            setRevision(value => value + 1);
        } catch (reason) {
            failure(reason);
        } finally {
            setBusy(false);
        }
    }

    function move(index, direction) {
        const ids = result.banners.map(item => item.id);
        const target = index + direction;
        [ids[index], ids[target]] = [ids[target], ids[index]];
        mutate('banner/thu-tu', 'patch', { ids }, 'Đã cập nhật thứ tự banner.');
    }

    const visibleCount = result?.banners.filter(item => item.active).length ?? 0;
    return <section className="adm-catalog">
        <div className="adm-heading">
            <h1>Quản lý banner</h1>
            {!editor && <button className="adm-primary" disabled={!result || busy}
                onClick={() => edit({ artwork: true, button: 'Khám phá ngay', active: false })}><Icon name="plus" /> Thêm banner</button>}
        </div>
        {notice && <p role="status" className="adm-success">{notice}</p>}
        {!editor && error && <p className="adm-error" role="alert">{error} <button className="adm-neutral" onClick={() => setRevision(n => n + 1)}>Tải lại</button></p>}
        {!result && !error && <p role="status">Đang tải banner…</p>}
        {editor && <BannerForm banner={editor} categories={result.categories} busy={busy} error={error} onCancel={() => edit(null)}
            onSave={data => mutate(editor.id ? `banner/${editor.id}` : 'banner', 'post', data, 'Đã lưu banner.')} />}
        {result && !editor && <>
            <div className="adm-heading">
                <span>{visibleCount}/{result.banners.length} banner đang hiển thị
                    {visibleCount > 1 && ' · Tự chuyển sau 5 giây'}</span>
                <a href="/" target="_blank" rel="noreferrer">Xem trang chủ ↗</a>
            </div>
            {!result.banners.length && <p>Chưa có banner. Chọn “Thêm banner” để bắt đầu.</p>}
            {result.banners.map((row, index) => {
                const path = `banner/${row.id}`;
                const category = result.categories.find(item => item.id === row.category_id);
                return <article key={row.id} className="adm-card adm-banner-row">
                    <img src={row.image} alt={row.alt || row.title} />
                    <div>
                        <span className={row.active ? 'adm-badge is-on' : 'adm-badge'}>{row.active ? 'Hiển thị' : 'Đã ẩn'}</span>
                        <h2>{row.title}</h2>
                        <small>{row.button ? `${row.button} → ${category?.ten ?? 'Tất cả sản phẩm'}` : 'Không có nút liên kết'}</small>
                    </div>
                    <div className="adm-actions">
                        <button className="adm-neutral adm-icon-button" disabled={busy || !index} title="Đưa lên" aria-label={`Đưa lên · ${row.title}`} onClick={() => move(index, -1)}>↑</button>
                        <button className="adm-neutral adm-icon-button" disabled={busy || index === result.banners.length - 1} title="Đưa xuống" aria-label={`Đưa xuống · ${row.title}`} onClick={() => move(index, 1)}>↓</button>
                        <EditButton label={`Sửa ${row.title}`} disabled={busy} onClick={() => edit(row)} />
                        <VisibilityButton active={row.active} name={row.title} disabled={busy}
                            onClick={() => mutate(path, 'patch', { active: !row.active }, row.active ? 'Đã ẩn banner.' : 'Đã hiện banner.')} />
                        <button className="adm-warn adm-icon-button" disabled={busy} title="Xóa banner" aria-label={`Xóa ${row.title}`} onClick={() => {
                            if (window.confirm(`Xóa banner “${row.title}” và ảnh đã tải lên? Thao tác này không thể hoàn tác.`)) {
                                mutate(path, 'delete', null, 'Đã xóa banner.');
                            }
                        }}><Icon name="trash" /></button>
                    </div>
                </article>;
            })}
        </>}
    </section>;
}
