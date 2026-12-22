<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PayOS\Exceptions\APIException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class PaymentService
{
    public function __construct(private PayOSGateway $gateway, private PaymentLedger $ledger) {}

    public function available(): bool
    {
        return $this->gateway->ready() && config('services.ghn.enabled');
    }

    // Called inside the order transaction, before any payOS network request.
    public function reserve(object $order): void
    {
        abort_unless($this->available(), 503, 'Thanh toán payOS tạm thời chưa khả dụng.');
        abort_unless(preg_match('/^[1-9]\d{0,14}(\.0+)?$/D', (string) $order->tong_tien),
            422, 'Tổng tiền không phù hợp để thanh toán qua payOS. Vui lòng chọn COD.');
        DB::table('thanh_toan')->insert([
            'id_don_hang' => $order->id, 'phuong_thuc' => 'PAYOS',
            'ma_thanh_toan' => random_int(1000000000000, 9999999999999),
            'so_tien' => (int) $order->tong_tien, 'het_han_luc' => now()->addMinutes(15)->toIso8601String(),
            'ngay_tao' => now()->toIso8601String(), 'ngay_cap_nhat' => now()->toIso8601String(),
        ]);
    }

    private function attempts(int $orderId): Builder
    {
        return DB::table('thanh_toan')->where('id_don_hang', $orderId);
    }

    private function latest(int $orderId): object
    {
        return $this->attempts($orderId)->latest('id')->first() ?? abort(404, 'Không có yêu cầu thanh toán.');
    }

    public function start(object $order): array
    {
        $attempt = $this->latest($order->id);
        if ($attempt->ngay_gui && $attempt->trang_thai === 'PENDING' && $attempt->payment_link_id) {
            return $this->status($order);
        }
        if ($attempt->trang_thai === 'PENDING' && ! $attempt->ngay_gui) {
            // Atomic claim survives a lost HTTP response or a restart.
            $claimed = DB::transaction(function () use ($order, $attempt) {
                $locked = DB::table('don_hang')->where('id', $order->id)->lockForUpdate()->firstOrFail();
                if ($locked->trang_thai === 'CANCELLED' || $locked->trang_thai_thanh_toan !== 'UNPAID'
                    || $this->needsReview($order->id) || CarbonImmutable::parse($attempt->het_han_luc)->isPast()) {
                    return false;
                }

                return DB::table('thanh_toan')->where('id', $attempt->id)->whereNull('ngay_gui')
                    ->where('trang_thai', 'PENDING')->update(['ngay_gui' => now()->toIso8601String()]);
            }, 3);
            if ($claimed) {
                try {
                    $result = $this->gateway->create($attempt, $order->ma_don_hang);
                    $this->applyResponse($attempt, $result, true);
                } catch (Throwable $e) {
                    $this->logFailure($attempt, $e);

                    return $this->view($order->id, false);
                }
            }
        }

        return $this->view($order->id);
    }

    public function status(object $order): array
    {
        $attempt = $this->latest($order->id);
        $synced = $attempt->trang_thai !== 'PENDING' || $this->sync($attempt);

        return $this->view($order->id, $synced);
    }

    public function retry(object $order, int $id): array
    {
        $attempt = $this->latest($order->id);
        abort_unless($attempt->id == $id, 409, 'Yêu cầu đã thay đổi. Vui lòng tải lại.');
        if ($attempt->trang_thai === 'PENDING') {
            return $this->status($order);
        }
        abort_unless($this->view($order->id)['canRetry'], 409, 'Không thể thanh toán lại đơn này.');
        abort_unless($this->sync($attempt), 503, 'Chưa xác minh được yêu cầu cũ. Vui lòng thử lại sau.');
        DB::transaction(function () use ($order, $id) {
            $orders = DB::table('don_hang')->where('id', $order->id);
            $locked = $orders->lockForUpdate()->firstOrFail();
            $state = $this->view($locked->id);
            abort_unless($state['id'] == $id && $state['canRetry'], 409, 'Yêu cầu đã thay đổi. Vui lòng tải lại.');
            $this->reserve($locked);
            $orders->update(['trang_thai_thanh_toan' => 'UNPAID', 'ngay_cap_nhat' => now()->toIso8601String()]);
        }, 3);

        return $this->start($order);
    }

    public function cancel(object $order, int $id): array
    {
        $attempt = $this->latest($order->id);
        abort_unless($attempt->id == $id && $attempt->trang_thai === 'PENDING', 409, 'Yêu cầu không còn hiệu lực.');
        abort_unless($this->sync($attempt), 503, 'Chưa xác minh được trạng thái tại payOS.');
        $state = $this->view($order->id);
        abort_unless($state['id'] == $id && $state['canCancel'], 409, 'Không thể hủy yêu cầu này.');
        abort_unless($this->cancelLink($attempt), 409, 'Trạng thái đã thay đổi. Vui lòng kiểm tra lại.');

        return $this->view($order->id);
    }

    // Never create a payment link just to cancel it. The caller rechecks this
    // attempt under the order lock after all network calls have completed.
    public function prepareOrderCancellation(int $orderId): int
    {
        $attempt = $this->latest($orderId);
        if (! $attempt->ngay_gui || in_array($attempt->trang_thai, ['CANCELLED', 'FAILED'], true)) {
            return $attempt->id;
        }

        abort_unless($this->sync($attempt), 503, 'Chưa xác minh được trạng thái tại payOS.');
        $state = $this->view($orderId);
        abort_if($state['id'] != $attempt->id || $state['received'] > 0 || $state['review'],
            409, 'Thanh toán đã thay đổi hoặc cần đối soát.');
        if ($state['status'] === 'PENDING') {
            abort_unless($state['canCancel'] && $this->cancelLink($attempt),
                409, 'Chưa thể đóng yêu cầu thanh toán. Vui lòng kiểm tra lại.');
        }

        return $attempt->id;
    }

    public function finishOrderCancellation(int $orderId, int $attemptId): void
    {
        $attempt = $this->latest($orderId);
        abort_unless($attempt->id == $attemptId, 409, 'Yêu cầu thanh toán đã thay đổi. Vui lòng tải lại.');
        if ($attempt->trang_thai === 'PENDING') {
            // start() needs the same order lock before it can claim an unsent request.
            abort_if($attempt->ngay_gui || $attempt->payment_link_id, 409, 'Yêu cầu thanh toán đang được xử lý.');
            $this->attempts($orderId)->where('id', $attemptId)->update([
                'trang_thai' => 'CANCELLED', 'ngay_cap_nhat' => now()->toIso8601String(),
            ]);
        }
    }

    private function cancelLink(object $attempt): bool
    {
        try {
            $result = $this->gateway->cancel($attempt->ma_thanh_toan);
            $this->applyResponse($attempt, $result);

            return in_array($result['status'], ['CANCELLED', 'EXPIRED', 'FAILED'], true);
        } catch (Throwable $e) {
            $this->logFailure($attempt, $e);
            abort(503, 'Chưa xác nhận được việc hủy tại payOS. Vui lòng kiểm tra lại.');
        }
    }

    public function sync(object $attempt): bool
    {
        $order = DB::table('don_hang')->find($attempt->id_don_hang);
        $closed = $order->trang_thai === 'CANCELLED' || CarbonImmutable::parse($attempt->het_han_luc)->isPast();
        if (! $attempt->ngay_gui && ! $closed && $attempt->trang_thai === 'PENDING') {
            return $this->start($order)['synced'];
        }
        try {
            $result = $this->gateway->get($attempt->ma_thanh_toan);
            $this->applyResponse($attempt, $result);
            $oldFunds = $this->attempts($order->id)->where('id', '<', $attempt->id)->where('da_nhan', '>', 0)->exists();
            if (($closed || $oldFunds || $attempt->trang_thai !== 'PENDING') && $result['status'] === 'PENDING'
                && $result['amountPaid'] === 0 && ! DB::table('thanh_toan')->where('id', $attempt->id)->where('da_nhan', '>', 0)->exists()) {
                return $this->cancelLink($attempt);
            }

            // A stale PROCESSING response must never authorize another link.
            return $result['status'] !== 'PROCESSING' && ($attempt->trang_thai === 'PENDING'
                || in_array($result['status'], ['CANCELLED', 'EXPIRED', 'FAILED', 'PAID'], true));
        } catch (Throwable $e) {
            // Only an explicit absence after the create call has timed out permits a replacement.
            if (! $attempt->payment_link_id && $e instanceof APIException && $e->status === 404
                && (! $attempt->ngay_gui || CarbonImmutable::parse($attempt->ngay_gui)->lt(now()->subMinute()))) {
                DB::table('thanh_toan')->where('id', $attempt->id)->whereNull('payment_link_id')
                    ->where('trang_thai', 'PENDING')->update(['trang_thai' => $closed ? 'EXPIRED' : 'FAILED',
                        'ngay_cap_nhat' => now()->toIso8601String()]);

                return true;
            }
            $this->logFailure($attempt, $e);
            DB::table('thanh_toan')->where('id', $attempt->id)->update(['ngay_cap_nhat' => now()->toIso8601String()]);

            return false;
        }
    }

    private function applyResponse(object $attempt, array $data, bool $created = false): void
    {
        $link = $data[$created ? 'paymentLinkId' : 'id'] ?? null;
        $status = $data['status'] ?? null;
        $url = $data['checkoutUrl'] ?? "https://pay.payos.vn/web/$link";
        abort_unless(is_string($link) && preg_match('/^[a-zA-Z0-9_-]{1,100}$/D', $link)
            && ($data['orderCode'] ?? null) === (int) $attempt->ma_thanh_toan
            && ($data['amount'] ?? null) === (int) $attempt->so_tien
            && ($data['currency'] ?? 'VND') === 'VND'
            && in_array($status, ['PENDING', 'PROCESSING', 'PAID', 'UNDERPAID', 'EXPIRED', 'CANCELLED', 'FAILED'], true)
            && is_string($url) && preg_match('~^https://(?:pay|checkout)\.payos\.vn/(?:web/)?'.preg_quote($link, '~').'/?$~D', $url)
            && ($created ? $status === 'PENDING' : (is_int($data['amountPaid'] ?? null) && $data['amountPaid'] >= 0
                && (! in_array($status, ['PAID', 'UNDERPAID'], true) || $data['amountPaid'] > 0)
                && is_array($data['transactions'] ?? null))), 502, 'Phản hồi payOS không khớp.');
        $this->ledger->apply($attempt, $link, $data['transactions'] ?? [], $status, $data['amountPaid'] ?? 0, $url);
    }

    public function webhook(array $data): void
    {
        if ($data['orderCode'] === 123 && $data['paymentLinkId'] === '124c33293c43417ab7879e14c8d9eb18') {
            return;
        }
        $attempt = DB::table('thanh_toan')->where('ma_thanh_toan', $data['orderCode'])->first();
        if (! $attempt) {
            Log::notice('payOS không tìm thấy mã thanh toán', ['code' => $data['orderCode']]);

            return;
        }
        if (! $attempt->payment_link_id) {
            // A webhook may arrive before the create response. Bind only via the merchant API.
            abort_unless($this->sync($attempt), 503, 'Đang xác minh liên kết.');
            $attempt = DB::table('thanh_toan')->find($attempt->id);
        }
        abort_unless($attempt->payment_link_id === $data['paymentLinkId'] && $data['currency'] === 'VND',
            422, 'Liên kết hoặc tiền tệ không khớp.');
        $this->ledger->apply($attempt, $data['paymentLinkId'], [$data]);
    }

    private function needsReview(int $orderId): bool
    {
        return $this->attempts($orderId)->where(function (Builder $query) {
            $query->whereNotNull('can_doi_soat')->orWhere(fn (Builder $row) => $row
                ->where('da_nhan', '>', 0)->where('trang_thai', '<>', 'PAID'));
        })->exists();
    }

    private function view(int $orderId, bool $synced = true): array
    {
        $order = DB::table('don_hang')->find($orderId);
        $payment = $this->latest($orderId);
        $review = $this->needsReview($orderId);
        $open = $order->trang_thai !== 'CANCELLED' && in_array($order->trang_thai_thanh_toan, ['UNPAID', 'FAILED'], true)
            && ! $review && $synced && (int) $order->tong_tien === (int) $payment->so_tien;
        $pending = $payment->trang_thai === 'PENDING';
        $expired = $pending && CarbonImmutable::parse($payment->het_han_luc)->isPast();
        $active = $open && $pending && $payment->payment_link_id && ! $expired;

        return [
            'id' => $payment->id, 'status' => $payment->trang_thai, 'amount' => (int) $payment->so_tien,
            'received' => (int) $this->attempts($orderId)->sum('da_nhan'), 'review' => $review, 'synced' => $synced,
            'expired' => $expired,
            'orderCancelled' => $order->trang_thai === 'CANCELLED',
            'expiresAt' => $payment->het_han_luc, 'checkoutUrl' => $active ? $payment->checkout_url : null,
            'canCancel' => $active, 'canRetry' => $open && ! $pending && $payment->trang_thai !== 'PAID',
        ];
    }

    private function logFailure(object $attempt, Throwable $e): void
    {
        Log::warning('Không thể đồng bộ payOS', [
            'payment' => $attempt->id, 'type' => $e::class,
            'status' => $e instanceof HttpExceptionInterface ? $e->getStatusCode() : null,
            'source' => basename($e->getFile()).':'.$e->getLine(),
        ]);
    }
}
