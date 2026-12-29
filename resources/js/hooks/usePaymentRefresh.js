import { useEffect, useState } from 'react';

export function waitingForPayment(order) {
    return order?.phuong_thuc_thanh_toan === 'PAYOS' && order.trang_thai !== 'CANCELLED'
        && order.trang_thai_thanh_toan === 'UNPAID';
}

// Refresh the shop's order snapshot while waiting for a webhook or scheduled reconciliation.
export default function usePaymentRefresh(enabled) {
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        if (!enabled) return;
        let timer;
        function refresh() {
            if (!document.hidden) setRevision(value => value + 1);
        }
        function watch() {
            clearInterval(timer);
            if (document.hidden) return;
            let remaining = 12;
            timer = setInterval(() => {
                refresh();
                if (--remaining === 0) clearInterval(timer);
            }, 10000);
        }
        function resume() {
            refresh();
            watch();
        }
        watch();
        document.addEventListener('visibilitychange', resume);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', resume);
        };
    }, [enabled]);
    return revision;
}
