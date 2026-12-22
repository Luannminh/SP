import { requestMessage } from '../services/shop';

export const statusLabels = {
    PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PROCESSING: 'Đang chuẩn bị',
    SHIPPING: 'Đang giao', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy',
};
export const paymentLabels = {
    UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán', FAILED: 'Thanh toán thất bại', REFUNDED: 'Đã hoàn tiền',
};
export const methodLabels = { COD: 'Khi nhận hàng (COD)', PAYOS: 'Chuyển khoản qua payOS' };

export function formatDate(value) {
    return value ? value.slice(0, 10).split('-').reverse().join('/') : '—';
}

export function orderError(error) {
    const status = error.response?.status;
    // Route throttling answers in English. The OTP resend guard already answers in Vietnamese.
    if (status === 429 && error.response.data?.message === 'Too Many Attempts.') {
        const seconds = Number(error.response.headers['retry-after']);
        return `Bạn thao tác quá nhanh. Vui lòng thử lại ${seconds > 0 ? `sau ${seconds} giây` : 'sau ít phút'}.`;
    }
    if (status === 419) return 'Phiên làm việc đã hết hạn. Vui lòng tải lại trang.';
    if (status >= 500 && status !== 503) return 'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.';

    return requestMessage(error);
}
