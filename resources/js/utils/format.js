/**
 * Định dạng giá theo kiểu Việt Nam: 350000 -> "350.000đ".
 * Số nguyên đồng, ngăn cách hàng nghìn bằng dấu chấm, đuôi "đ".
 */
export function formatPrice(value) {
    if (value === null || value === undefined || value === '') {
        return 'Liên hệ';
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return 'Liên hệ';
    }

    const rounded = Math.round(number);
    const sign = rounded < 0 ? '-' : '';
    const digits = Math.abs(rounded)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${sign}${digits}đ`;
}
