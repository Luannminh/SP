<?php

namespace App\Http\Controllers\Api;

use App\Services\StoreCart;
use App\Services\VoucherService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CustomerVoucherController
{
    public function __construct(private StoreCart $cart, private VoucherService $vouchers) {}

    public function index(Request $request)
    {
        return $this->wallet($this->customerId($request));
    }

    public function store(Request $request)
    {
        $customer = $this->customerId($request);
        $code = $request->validate(['ma' => 'required|string|max:50|regex:/^[a-zA-Z0-9_-]+$/D'])['ma'];
        DB::transaction(function () use ($customer, $code) {
            $voucher = DB::table('khuyen_mai')->where('ma', strtoupper($code))->sharedLock()->first();
            if ($error = $this->vouchers->unavailableReason($voucher)) {
                throw ValidationException::withMessages(['ma' => $error]);
            }
            DB::table('voucher_da_luu')->upsert([
                'id_khach_hang' => $customer, 'id_khuyen_mai' => $voucher->id, 'ma_da_luu' => $voucher->ma,
            ], ['id_khach_hang', 'id_khuyen_mai'], ['ma_da_luu']);
        });

        return $this->wallet($customer);
    }

    public function destroy(Request $request, string $id)
    {
        $customer = $this->customerId($request);
        abort_unless(filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]), 404);
        DB::table('voucher_da_luu')->where('id_khach_hang', $customer)->where('id_khuyen_mai', $id)->delete();

        return $this->wallet($customer);
    }

    private function customerId(Request $request): int
    {
        return $this->cart->customer($request)?->id ?? abort(401, 'Vui lòng đăng nhập.');
    }

    private function wallet(int $customer)
    {
        // Saving one code does not grant access to a replacement code on the same record.
        $rows = DB::table('khuyen_mai as v')
            ->leftJoin('voucher_da_luu as s', fn ($join) => $join->on('s.id_khuyen_mai', '=', 'v.id')
                ->on('s.ma_da_luu', '=', 'v.ma')->where('s.id_khach_hang', $customer))
            ->where(fn ($query) => $query->whereNotNull('s.id_khuyen_mai')->orWhere('v.hien_thi_tai_khoan', true))
            ->orderBy('v.ngay_ket_thuc')->orderBy('v.id')->get(['v.*', 's.id_khuyen_mai as saved']);
        $result = [];
        foreach ($rows as $row) {
            $reason = $this->vouchers->unavailableReason($row);
            if (! $row->saved && $reason) {
                continue;
            }
            $result[] = [
                'id' => $row->id, 'ma' => $row->ma, 'ten' => $row->ten, 'mo_ta' => $row->mo_ta,
                'pham_vi_ap_dung' => $row->pham_vi_ap_dung, 'loai_giam_gia' => $row->loai_giam_gia,
                'gia_tri_giam' => $row->gia_tri_giam, 'gia_tri_don_toi_thieu' => $row->gia_tri_don_toi_thieu,
                'muc_giam_toi_da' => $row->muc_giam_toi_da,
                'ngay_ket_thuc' => CarbonImmutable::parse($row->ngay_ket_thuc)->toIso8601String(),
                'saved' => (bool) $row->saved, 'unavailable' => $reason,
            ];
        }

        return response()->json($result)->header('Cache-Control', 'private, no-store');
    }
}
