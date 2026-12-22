<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockLedger
{
    public function change(object $variant, object $lot, int $delta, string $type, ?int $admin, string $reason, ?int $order = null): void
    {
        $before = (int) $variant->so_luong_ton;
        $after = $before + $delta;
        $remaining = $lot->so_luong_con_lai + $delta;
        if ($after < 0 || $remaining < 0 || $after > 2147483647 || $remaining > 2147483647) {
            throw ValidationException::withMessages(['so_luong' => 'Số lượng tồn sau giao dịch vượt giới hạn.']);
        }

        DB::table('lo_hang')->where('id', $lot->id)->update(['so_luong_con_lai' => $remaining, 'ngay_cap_nhat' => now()]);
        DB::table('bien_the_san_pham')->where('id', $variant->id)->update(['so_luong_ton' => $after, 'ngay_cap_nhat' => now()]);
        DB::table('giao_dich_kho')->insert([
            'id_bien_the' => $variant->id, 'id_lo_hang' => $lot->id, 'id_quan_tri_vien' => $admin, 'id_don_hang' => $order,
            'loai_giao_dich' => $type, 'so_luong_thay_doi' => $delta, 'ton_truoc' => $before, 'ton_sau' => $after,
            'ghi_chu' => $reason,
        ]);
        $variant->so_luong_ton = $after;
    }
}
