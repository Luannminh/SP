<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class OrderCancellationService
{
    public function __construct(
        private StockLedger $ledger,
        private VoucherService $vouchers,
        private PaymentService $payments,
    ) {}

    // A single payment query for the whole page, including earlier attempts.
    public function cancellableIds(Collection $orders, bool $admin = false): Collection
    {
        $states = $admin ? ['PENDING', 'CONFIRMED', 'PROCESSING'] : ['PENDING', 'CONFIRMED'];
        $eligible = $orders->whereIn('trang_thai', $states)
            ->whereIn('trang_thai_thanh_toan', ['UNPAID', 'FAILED']);
        $ids = $eligible->where('phuong_thuc_thanh_toan', 'COD')->pluck('id');
        $online = $eligible->where('phuong_thuc_thanh_toan', 'PAYOS')->pluck('id');
        if ($online->isEmpty()) {
            return $ids;
        }

        $unpaid = DB::table('thanh_toan')->whereIn('id_don_hang', $online)
            ->groupBy('id_don_hang')
            ->havingRaw("MAX(da_nhan) = 0 AND COUNT(can_doi_soat) = 0 AND COUNT(CASE WHEN trang_thai = 'PAID' THEN 1 END) = 0")
            ->pluck('id_don_hang');

        return $ids->concat($unpaid);
    }

    public function canCancel(object $order, bool $admin = false): bool
    {
        return $this->cancellableIds(collect([$order]), $admin)->contains($order->id);
    }

    // The query already restricts the order to the caller's authorized scope.
    public function cancel(Builder $orders, string $reason, ?int $admin = null): void
    {
        $order = (clone $orders)->first() ?? abort(404, 'Không tìm thấy đơn hàng.');
        if ($order->trang_thai === 'CANCELLED') {
            return;
        }

        $attemptId = null;
        if ($order->phuong_thuc_thanh_toan === 'PAYOS') {
            abort_unless($this->canCancel($order, $admin !== null), 409, 'Không thể hủy đơn ở trạng thái hiện tại.');
            $attemptId = $this->payments->prepareOrderCancellation($order->id);
        }

        DB::transaction(function () use ($orders, $order, $attemptId, $reason, $admin) {
            $query = (clone $orders)->where('id', $order->id);
            $locked = $query->lockForUpdate()->first() ?? abort(404, 'Không tìm thấy đơn hàng.');
            if ($locked->trang_thai === 'CANCELLED') {
                return;
            }
            abort_unless($locked->phuong_thuc_thanh_toan === $order->phuong_thuc_thanh_toan
                && $this->canCancel($locked, $admin !== null), 409, 'Không thể hủy đơn ở trạng thái hiện tại.');
            if ($attemptId !== null) {
                $this->payments->finishOrderCancellation($locked->id, $attemptId);
            }

            $note = $admin === null ? 'Khách hàng hủy đơn. '.$reason : $reason;
            $this->releaseStock($locked->id, $admin, $note);
            foreach ([$locked->id_khuyen_mai, $locked->id_khuyen_mai_van_chuyen] as $voucherId) {
                if ($voucherId !== null) {
                    $this->vouchers->release($voucherId);
                }
            }
            $query->update([
                'trang_thai' => 'CANCELLED', 'ngay_huy' => now(), 'ly_do_huy' => $reason, 'ngay_cap_nhat' => now(),
            ]);
            DB::table('lich_su_trang_thai_don_hang')->insert([
                'id_don_hang' => $locked->id, 'id_quan_tri_vien' => $admin,
                'trang_thai' => 'CANCELLED', 'ghi_chu' => $note,
            ]);
        }, 3);
    }

    private function releaseStock(int $order, ?int $admin, string $reason): void
    {
        $allocations = DB::table('giao_dich_kho')->where('id_don_hang', $order)
            ->where('loai_giao_dich', 'EXPORT')->where('so_luong_thay_doi', '<', 0)
            ->select('id_bien_the', 'id_lo_hang')->selectRaw('-SUM(so_luong_thay_doi) as quantity')
            ->groupBy('id_bien_the', 'id_lo_hang')->orderBy('id_bien_the')->orderBy('id_lo_hang')->get();
        if ($allocations->isEmpty()) {
            return;
        }
        $variants = DB::table('bien_the_san_pham')->whereIn('id', $allocations->pluck('id_bien_the')->unique()->all())
            ->orderBy('id')->lockForUpdate()->get()->keyBy('id');
        foreach ($allocations as $allocation) {
            $lot = DB::table('lo_hang')->where('id', $allocation->id_lo_hang)->where('id_bien_the', $allocation->id_bien_the)
                ->lockForUpdate()->first();
            abort_unless($lot !== null && $variants->has($allocation->id_bien_the), 409, 'Thiếu lô gốc để hoàn tồn cho đơn này.');
            $this->ledger->change($variants[$allocation->id_bien_the], $lot, (int) $allocation->quantity, 'RETURN', $admin, $reason, $order);
        }
    }
}
