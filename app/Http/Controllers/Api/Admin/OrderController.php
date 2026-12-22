<?php

namespace App\Http\Controllers\Api\Admin;

use App\Services\OrderCancellationService;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController
{
    public function __construct(private OrderCancellationService $cancellation) {}

    private const NEXT = [
        'PENDING' => 'CONFIRMED', 'CONFIRMED' => 'PROCESSING',
        'PROCESSING' => 'SHIPPING', 'SHIPPING' => 'DELIVERED',
    ];

    public function index(Request $request)
    {
        $filters = $request->validate([
            'q' => 'nullable|string|max:255',
            'status' => ['nullable', Rule::in([...array_keys(self::NEXT), 'DELIVERED', 'CANCELLED'])],
        ]);
        $query = DB::table('don_hang');
        if (filled($filters['q'] ?? null)) {
            $term = '%'.$filters['q'].'%';
            $query->where(fn (Builder $row) => $row->whereLike('ma_don_hang', $term)
                ->orWhereLike('ten_khach_hang', $term)->orWhereLike('sdt_khach_hang', $term));
        }
        if (isset($filters['status'])) {
            $query->where('trang_thai', $filters['status']);
        }

        return $query->orderByDesc('id')->paginate(10, [
            'id', 'ma_don_hang', 'ten_khach_hang', 'trang_thai', 'trang_thai_thanh_toan', 'phuong_thuc_thanh_toan', 'tong_tien', 'ngay_tao',
        ])->withQueryString();
    }

    public function show(string $id): array
    {
        $order = $this->order($id)->first() ?? abort(404, 'Không tìm thấy đơn hàng.');
        $next = self::NEXT[$order->trang_thai] ?? null;
        $states = $next === null ? [] : [$next];
        if ($this->cancellation->canCancel($order, admin: true)) {
            $states[] = 'CANCELLED';
        }

        return [
            'order' => $order, 'next_states' => $states, 'can_mark_paid' => $this->canMarkPaid($order),
            'payments' => $order->phuong_thuc_thanh_toan === 'PAYOS'
                ? DB::table('thanh_toan')->where('id_don_hang', $id)->latest('id')
                    ->get(['id', 'ma_thanh_toan', 'ma_giao_dich', 'trang_thai', 'da_nhan', 'ngay_thanh_toan', 'can_doi_soat'])
                : [],
            'transactions' => $order->phuong_thuc_thanh_toan === 'PAYOS'
                ? DB::table('giao_dich_thanh_toan as g')->join('thanh_toan as t', 't.id', '=', 'g.id_thanh_toan')
                    ->where('t.id_don_hang', $id)->orderByDesc('g.id')->get(['g.*', 't.ma_thanh_toan'])
                : [],
            'invoice_id' => DB::table('hoa_don')->where('id_don_hang', $order->id)->value('id'),
            'items' => DB::table('chi_tiet_don_hang')->where('id_don_hang', $order->id)->orderBy('id')->get(),
            'history' => DB::table('lich_su_trang_thai_don_hang as h')->leftJoin('quan_tri_vien as a', 'a.id', '=', 'h.id_quan_tri_vien')
                ->where('h.id_don_hang', $order->id)->orderByDesc('h.id')->get(['h.*', 'a.ho_ten as nguoi_thuc_hien']),
        ];
    }

    public function transition(Request $request, string $id): array
    {
        $data = $request->validate([
            'trang_thai' => ['required', Rule::in([...array_values(self::NEXT), 'CANCELLED'])],
            'ghi_chu' => 'required_if:trang_thai,CANCELLED|nullable|string|max:1000',
        ]);
        $query = $this->order($id);
        $admin = $request->user('sanctum')->id;
        if ($data['trang_thai'] === 'CANCELLED') {
            $this->cancellation->cancel($query, $data['ghi_chu'], $admin);

            return $this->show($id);
        }

        DB::transaction(function () use ($query, $admin, $data) {
            $order = $query->lockForUpdate()->first() ?? abort(404, 'Không tìm thấy đơn hàng.');
            $state = $data['trang_thai'];
            if ($state === $order->trang_thai) {
                return;
            }
            $note = $data['ghi_chu'] ?? null;
            $changes = match ($state) {
                'CONFIRMED' => ['ngay_xac_nhan' => now()],
                'DELIVERED' => ['ngay_giao' => now()],
                default => [],
            };
            abort_unless((self::NEXT[$order->trang_thai] ?? null) === $state, 409, 'Không thể chuyển sang trạng thái này.');
            $query->update($changes + ['trang_thai' => $state, 'ngay_cap_nhat' => now()]);
            $this->record($order->id, $admin, $state, $note);
        }, 3);

        return $this->show($id);
    }

    public function markPaid(Request $request, string $id): array
    {
        $query = $this->order($id);
        DB::transaction(function () use ($request, $query) {
            $order = $query->lockForUpdate()->first() ?? abort(404, 'Không tìm thấy đơn hàng.');
            if ($order->trang_thai_thanh_toan === 'PAID') {
                return;
            }
            abort_unless($this->canMarkPaid($order), 409, 'Chỉ xác nhận thu COD sau khi đơn đã giao.');
            $query->update(['trang_thai_thanh_toan' => 'PAID', 'ngay_thanh_toan' => now()->toIso8601String(), 'ngay_cap_nhat' => now()]);
            $this->record($order->id, $request->user('sanctum')->id, $order->trang_thai, 'Đã xác nhận thu tiền COD.');
        }, 3);

        return $this->show($id);
    }

    private function record(int $order, int $admin, string $state, ?string $note): void
    {
        DB::table('lich_su_trang_thai_don_hang')->insert([
            'id_don_hang' => $order, 'id_quan_tri_vien' => $admin, 'trang_thai' => $state, 'ghi_chu' => $note,
        ]);
    }

    private function canMarkPaid(object $order): bool
    {
        return $order->trang_thai === 'DELIVERED' && $order->phuong_thuc_thanh_toan === 'COD'
            && $order->trang_thai_thanh_toan === 'UNPAID';
    }

    private function order(string $id): Builder
    {
        abort_unless(filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]), 404);

        return DB::table('don_hang')->where('id', $id);
    }
}
