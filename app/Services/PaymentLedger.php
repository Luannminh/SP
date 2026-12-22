<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PaymentLedger
{
    // All writers lock the order first, including admin cancellation and retry.
    public function apply(object $attempt, string $link, array $transactions, ?string $status = null,
        ?int $reported = null, ?string $url = null): void
    {
        DB::transaction(function () use ($attempt, $link, $transactions, $status, $reported, $url) {
            $orders = DB::table('don_hang')->where('id', $attempt->id_don_hang);
            $order = $orders->lockForUpdate()->firstOrFail();
            $payments = DB::table('thanh_toan')->where('id', $attempt->id);
            $payment = $payments->lockForUpdate()->firstOrFail();
            abort_if($payment->payment_link_id !== null && $payment->payment_link_id !== $link,
                409, 'Mã liên kết thanh toán không khớp.');

            $due = (int) $payment->so_tien;
            $now = now()->toIso8601String();
            $expires = CarbonImmutable::parse($payment->het_han_luc);
            $state = $payment->trang_thai;
            $review = $payment->can_doi_soat;
            $reference = $payment->ma_giao_dich;
            $latest = DB::table('thanh_toan')->where('id_don_hang', $order->id)->max('id') == $payment->id;
            $open = $latest && $order->trang_thai !== 'CANCELLED' && $order->phuong_thuc_thanh_toan === 'PAYOS'
                && in_array($order->trang_thai_thanh_toan, ['UNPAID', 'FAILED'], true)
                && (int) $order->tong_tien === $due
                && ! DB::table('thanh_toan')->where('id_don_hang', $order->id)->where('id', '<', $payment->id)
                    ->where(fn ($query) => $query->where('da_nhan', '>', 0)->orWhereNotNull('can_doi_soat'))->exists();

            foreach ($transactions as $tx) {
                $date = $this->transactionTime($tx);
                $inserted = DB::table('giao_dich_thanh_toan')->insertOrIgnore([
                    'id_thanh_toan' => $payment->id, 'ma_giao_dich' => $tx['reference'],
                    'so_tien' => $tx['amount'], 'ngay_giao_dich' => $date->toIso8601String(),
                ]);
                if (! $inserted) {
                    $old = DB::table('giao_dich_thanh_toan')->where('ma_giao_dich', $tx['reference'])->firstOrFail();
                    if ($old->id_thanh_toan != $payment->id || (int) $old->so_tien !== $tx['amount']) {
                        $review = 'Trùng mã giao dịch với thông tin khác';
                    }

                    continue;
                }
                if ($state !== 'PENDING' || ! $open || $date->greaterThanOrEqualTo($expires)) {
                    $review = 'Giao dịch muộn hoặc ngoài yêu cầu đang mở';
                }
                if ($date->lt(CarbonImmutable::parse($payment->ngay_tao)->subMinutes(5)) || $date->gt(now()->addMinutes(5))) {
                    $review = 'Thời gian giao dịch bất thường';
                }
                if ($state !== 'PAID') {
                    $reference = $tx['reference'];
                }
            }

            $entries = DB::table('giao_dich_thanh_toan')->where('id_thanh_toan', $payment->id);
            $sum = (int) $entries->sum('so_tien');
            $received = max($sum, (int) $payment->da_nhan, $reported ?? 0);
            if ($received > $due) {
                $review = 'Nhận thừa tiền';
            }
            if ($received > 0 && (! $open || in_array($status, ['CANCELLED', 'FAILED', 'EXPIRED'], true))
                && $state !== 'PAID') {
                $review ??= 'Có tiền trên yêu cầu không còn hiệu lực';
            }

            $changes = [
                'payment_link_id' => $link, 'checkout_url' => $payment->checkout_url ?? $url,
                'da_nhan' => $received, 'ma_giao_dich' => $reference, 'ngay_cap_nhat' => $now,
            ];
            // Never add amountPaid to the transaction sum. Both describe the same money.
            if ($state === 'PENDING' && $open && ! $review && $sum === $due && $received === $due
                && ($status === null || ($status === 'PAID' && $reported === $due))) {
                $state = 'PAID';
                $paidAt = $entries->orderByDesc('ngay_giao_dich')->value('ngay_giao_dich');
                $changes['ngay_thanh_toan'] = $paidAt;
                $orders->update(['trang_thai_thanh_toan' => 'PAID', 'ngay_thanh_toan' => $paidAt, 'ngay_cap_nhat' => $now]);
                DB::table('lich_su_trang_thai_don_hang')->insert([
                    'id_don_hang' => $order->id, 'trang_thai' => $order->trang_thai,
                    'ghi_chu' => 'payOS đã xác nhận đủ tiền.',
                ]);
            } elseif ($state === 'PENDING') {
                if (in_array($status, ['CANCELLED', 'EXPIRED', 'FAILED'], true)) {
                    $state = $status;
                } elseif ($expires->isPast()) {
                    $state = 'EXPIRED';
                }
                if ($state !== 'PENDING' && $received > 0) {
                    $review ??= 'Chưa khớp tiền khi đóng yêu cầu';
                }
                if ($open && $state === 'FAILED') {
                    $orders->update(['trang_thai_thanh_toan' => 'FAILED', 'ngay_cap_nhat' => $now]);
                }
            }
            if ($review && $review !== $payment->can_doi_soat) {
                Log::warning('payOS cần đối soát', ['payment' => $payment->id, 'reason' => $review]);
            }
            $payments->update($changes + ['trang_thai' => $state, 'can_doi_soat' => $review]);
        }, 3);
    }

    private function transactionTime(mixed $tx): CarbonImmutable
    {
        abort_unless(is_array($tx) && is_int($tx['amount'] ?? null) && $tx['amount'] > 0
            && is_string($tx['reference'] ?? null) && trim($tx['reference']) !== '' && strlen($tx['reference']) <= 255
            && is_string($tx['transactionDateTime'] ?? null),
            422, 'Thông tin giao dịch không hợp lệ.');

        // Webhooks may use local wall time, while paymentRequests->get returns ISO 8601.
        $value = $tx['transactionDateTime'];
        $format = match (true) {
            preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/D', $value) === 1 => 'Y-m-d H:i:s',
            preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/D', $value) === 1 => str_contains($value, '.') ? 'Y-m-d\TH:i:s.uP' : 'Y-m-d\TH:i:sP',
            default => abort(422, 'Định dạng thời gian giao dịch không hợp lệ.'),
        };
        $zone = new DateTimeZone('Asia/Ho_Chi_Minh');
        $date = DateTimeImmutable::createFromFormat('!'.$format, $value, $zone);
        abort_if($date === false || DateTimeImmutable::getLastErrors() !== false, 422, 'Thời gian giao dịch không hợp lệ.');

        return CarbonImmutable::instance($date)->setTimezone($zone);
    }
}
