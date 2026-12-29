<?php

namespace App\Http\Controllers\Api\Admin;

use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VoucherController
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'q' => 'nullable|string|max:255', 'dang_hoat_dong' => 'nullable|boolean',
            'pham_vi_ap_dung' => 'nullable|in:ORDER,SHIPPING',
        ]);
        $query = DB::table('khuyen_mai');
        if (filled($filters['q'] ?? null)) {
            $term = '%'.$filters['q'].'%';
            $query->where(fn (Builder $row) => $row->whereLike('ma', $term)->orWhereLike('ten', $term));
        }
        if (isset($filters['dang_hoat_dong'])) {
            $query->where('dang_hoat_dong', $request->boolean('dang_hoat_dong'));
        }
        if (isset($filters['pham_vi_ap_dung'])) {
            $query->where('pham_vi_ap_dung', $filters['pham_vi_ap_dung']);
        }

        return $query->orderByDesc('id')->paginate(10)->withQueryString();
    }

    public function show(string $id): object
    {
        return $this->find($id);
    }

    public function store(Request $request)
    {
        return response()->json($this->save($request), 201);
    }

    public function update(Request $request, string $id): object
    {
        return $this->save($request, $id);
    }

    public function status(Request $request, string $id): object
    {
        $data = $request->validate(['dang_hoat_dong' => 'required|boolean']);

        return DB::transaction(function () use ($id, $data) {
            $this->find($id, true);
            DB::table('khuyen_mai')->where('id', $id)->update($data + ['ngay_cap_nhat' => now()->toIso8601String()]);

            return $this->find($id);
        });
    }

    public function destroy(string $id)
    {
        DB::transaction(function () use ($id) {
            $voucher = $this->find($id, true);
            abort_if($voucher->so_lan_da_dung > 0 || DB::table('don_hang')->where('id_khuyen_mai', $voucher->id)
                ->orWhere('id_khuyen_mai_van_chuyen', $voucher->id)->exists(),
                409, 'Mã đã gắn với đơn hàng. Vui lòng tắt mã thay vì xóa.');
            DB::table('khuyen_mai')->where('id', $id)->delete();
        });

        return response()->noContent();
    }

    private function find(string $id, bool $lock = false): object
    {
        abort_unless(filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]), 404);
        $query = DB::table('khuyen_mai')->where('id', $id);
        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first() ?? abort(404, 'Không tìm thấy mã khuyến mãi.');
    }

    private function save(Request $request, ?string $id = null): object
    {
        $required = $id === null ? 'required' : 'sometimes|required';
        $data = $request->validate([
            'ma' => $required.'|string|max:50|regex:/^[a-zA-Z0-9_-]+$/D',
            'ten' => $required.'|string|max:255',
            'mo_ta' => 'nullable|string|max:5000',
            'pham_vi_ap_dung' => 'sometimes|required|in:ORDER,SHIPPING',
            'loai_giam_gia' => $required.'|in:PERCENTAGE,FIXED_AMOUNT',
            'gia_tri_giam' => $required.'|numeric|decimal:0,2|gt:0|max:999999999999',
            'gia_tri_don_toi_thieu' => 'sometimes|required|integer|min:0|max:999999999999',
            'muc_giam_toi_da' => 'nullable|integer|min:1|max:999999999999',
            'gioi_han_su_dung' => 'nullable|integer|min:1|max:2147483647',
            'ngay_bat_dau' => $required.'|date_format:Y-m-d\TH:i:sP,Y-m-d\TH:i:s\Z',
            'ngay_ket_thuc' => $required.'|date_format:Y-m-d\TH:i:sP,Y-m-d\TH:i:s\Z',
            'dang_hoat_dong' => 'sometimes|required|boolean',
            'hien_thi_tai_khoan' => 'sometimes|required|boolean',
        ]);
        if (isset($data['ma'])) {
            $data['ma'] = strtoupper($data['ma']);
        }

        try {
            return DB::transaction(function () use ($id, $data) {
                $current = $id === null ? null : $this->find($id, true);
                $values = $data + (array) $current;
                $amount = (float) $values['gia_tri_giam'];
                if ($values['loai_giam_gia'] === 'PERCENTAGE' && $amount > 100) {
                    throw ValidationException::withMessages(['gia_tri_giam' => 'Tỷ lệ giảm không được vượt quá 100%.']);
                }
                if ($values['loai_giam_gia'] === 'FIXED_AMOUNT' && floor($amount) !== $amount) {
                    throw ValidationException::withMessages(['gia_tri_giam' => 'Số tiền giảm phải là số nguyên đồng.']);
                }
                if (CarbonImmutable::parse($values['ngay_ket_thuc']) <= CarbonImmutable::parse($values['ngay_bat_dau'])) {
                    throw ValidationException::withMessages(['ngay_ket_thuc' => 'Thời điểm kết thúc phải sau thời điểm bắt đầu.']);
                }
                if (isset($values['gioi_han_su_dung']) && $values['gioi_han_su_dung'] < ($current->so_lan_da_dung ?? 0)) {
                    throw ValidationException::withMessages(['gioi_han_su_dung' => 'Giới hạn thấp hơn số lượt đã dùng.']);
                }

                $data['ngay_cap_nhat'] = now()->toIso8601String();
                if ($id === null) {
                    $id = DB::table('khuyen_mai')->insertGetId($data);
                } else {
                    DB::table('khuyen_mai')->where('id', $id)->update($data);
                }

                return $this->find($id);
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['ma' => 'Mã khuyến mãi đã tồn tại.']);
        }
    }
}
