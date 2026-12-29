import { useEffect, useState } from 'react';
import { requestMessage, shop } from '../../services/shop';

export function newAddress(customer) {
    return {
        ten_nguoi_nhan: customer?.ho_ten ?? '', so_dien_thoai: customer?.so_dien_thoai ?? '',
        dia_chi: '', tinh_thanh: '', phuong_xa: '', ghn_province_id: '', ghn_ward_id: '', la_mac_dinh: false,
    };
}

export function addressLabel(item) {
    const area = [item.phuong_xa, item.tinh_thanh].filter(Boolean).join(', ');
    return area && !item.dia_chi.endsWith(area) ? [item.dia_chi, area].join(', ') : item.dia_chi;
}

export function Field({ label, ...props }) {
    return <label className="dt-shop-field"><span>{label}</span><input {...props} /></label>;
}

function AreaSelect({ label, province, value, onChange, disabled }) {
    const [areas, setAreas] = useState(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (province === '') return;
        const controller = new AbortController();
        setError('');
        shop('dat-hang/khu-vuc', { params: { province_id: province }, signal: controller.signal })
            .then(({ areas }) => {
                if (!controller.signal.aborted) setAreas(Object.entries(areas).sort((a, b) => a[1].localeCompare(b[1], 'vi')));
            })
            .catch(error => {
                if (!controller.signal.aborted) setError(requestMessage(error));
            });
        return () => controller.abort();
    }, [province, attempt]);

    const missing = value && areas && !areas.some(([id]) => id === String(value));
    return <div>
        <label className="dt-shop-field">{label} *
            <select required disabled={disabled || !areas} value={missing ? '' : value || ''} onChange={event => onChange(Number(event.target.value) || '')}>
                <option value="">{province === '' ? 'Chọn tỉnh/thành trước' : error ? 'Chưa tải được' : areas ? 'Chọn ' + label.toLowerCase() : 'Đang tải…'}</option>
                {areas?.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
        </label>
        {missing && <p role="alert" className="dt-shop-error">Khu vực đã thay đổi. Vui lòng chọn lại.</p>}
        {error && <p role="alert" className="dt-shop-error">{error}{' '}
            <button type="button" className="dt-text-button" onClick={() => setAttempt(n => n + 1)}>Thử lại</button>
        </p>}
    </div>;
}

export default function AddressFields({ value, onChange, ghn, disabled }) {
    const update = changes => onChange({ ...value, ...changes });
    const text = key => ({
        disabled, required: true, value: value[key] ?? '', onChange: event => update({ [key]: event.target.value }),
    });
    return <>
        <div className="dt-address-pair">
            <Field label="Họ tên người nhận *" autoComplete="name" maxLength={255} {...text('ten_nguoi_nhan')} />
            <Field label="Số điện thoại *" type="tel" autoComplete="tel" pattern="0[0-9]{9}" {...text('so_dien_thoai')} />
        </div>
        <div className="dt-address-pair">
            {ghn ? <>
                <AreaSelect label="Tỉnh/thành phố" value={value.ghn_province_id} disabled={disabled}
                    onChange={id => update({ ghn_province_id: id, ghn_ward_id: '' })} />
                <AreaSelect key={value.ghn_province_id || ''} label="Phường/xã" province={value.ghn_province_id || ''}
                    value={value.ghn_ward_id} disabled={disabled} onChange={id => update({ ghn_ward_id: id })} />
            </> : <>
                <Field label="Tỉnh/thành phố *" autoComplete="address-level1" maxLength={255} {...text('tinh_thanh')} />
                <Field label="Phường/xã *" autoComplete="address-level2" maxLength={255} {...text('phuong_xa')} />
            </>}
        </div>
        <Field label="Số nhà, tên đường, thôn/ấp *" maxLength={1000} autoComplete="street-address" {...text('dia_chi')} />
    </>;
}
