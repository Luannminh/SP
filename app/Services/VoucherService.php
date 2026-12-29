<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VoucherService
{
    public function calculate(?string $code, int $subtotal, bool $redeem = false): array
    {
        if ($code === null) {
            return ['id_khuyen_mai' => null, 'ma_khuyen_mai' => null, 'tien_giam_gia' => 0];
        }

        $voucher = $this->eligible($code, $subtotal, 'ORDER', $redeem);
        $discount = $this->discount($voucher, $subtotal);
        if ($discount <= 0) {
            throw ValidationException::withMessages(['ma_khuyen_mai' => 'Mã không giảm được giá trị đơn này.']);
        }
        if ($redeem) {
            $this->consume($voucher);
        }

        return ['id_khuyen_mai' => $voucher->id, 'ma_khuyen_mai' => $voucher->ma, 'tien_giam_gia' => $discount];
    }

    public function shipping(?string $code, int $subtotal, array $rates, ?string $redeemMethod = null): array
    {
        $voucher = null;
        $discounts = array_fill_keys(array_keys($rates), 0);
        if ($code !== null) {
            if (! $rates) {
                throw ValidationException::withMessages(['ma_khuyen_mai_van_chuyen' => 'Nhập đủ địa chỉ trước khi áp dụng mã vận chuyển.']);
            }
            if (max($rates) === 0) {
                throw ValidationException::withMessages(['ma_khuyen_mai_van_chuyen' => 'Đơn đã được miễn phí vận chuyển. Vui lòng bỏ mã vận chuyển.']);
            }
            $voucher = $this->eligible($code, $subtotal, 'SHIPPING', $redeemMethod !== null);
            foreach ($rates as $method => $fee) {
                $discounts[$method] = $this->discount($voucher, $fee);
                $rates[$method] -= $discounts[$method];
            }
            if (($redeemMethod === null ? max($discounts) : ($discounts[$redeemMethod] ?? 0)) <= 0) {
                throw ValidationException::withMessages(['ma_khuyen_mai_van_chuyen' => 'Mã không giảm được phí vận chuyển này.']);
            }
            if ($redeemMethod !== null) {
                $this->consume($voucher);
            }
        }

        return [
            'id_khuyen_mai_van_chuyen' => $voucher?->id,
            'ma_khuyen_mai_van_chuyen' => $voucher?->ma,
            'shipping_discounts' => $discounts,
            'shipping' => $rates,
        ];
    }

    public function unavailableReason(?object $voucher): ?string
    {
        $now = CarbonImmutable::now();

        return match (true) {
            ! $voucher || ! $voucher->dang_hoat_dong => 'Mã khuyến mãi không khả dụng.',
            $now < CarbonImmutable::parse($voucher->ngay_bat_dau) => 'Mã khuyến mãi chưa có hiệu lực.',
            $now >= CarbonImmutable::parse($voucher->ngay_ket_thuc) => 'Mã khuyến mãi đã hết hạn.',
            $voucher->gioi_han_su_dung !== null && $voucher->so_lan_da_dung >= $voucher->gioi_han_su_dung => 'Mã đã hết lượt sử dụng.',
            default => null,
        };
    }

    private function eligible(string $code, int $subtotal, string $scope, bool $redeem): object
    {
        $shipping = $scope === 'SHIPPING';
        $query = DB::table('khuyen_mai')->where('ma', strtoupper($code));
        if ($redeem) {
            $query->lockForUpdate();
        }
        $voucher = $query->first();
        $error = $this->unavailableReason($voucher) ?? match (true) {
            $voucher->pham_vi_ap_dung !== $scope => $shipping
                ? 'Mã này chỉ giảm tiền hàng.' : 'Mã này chỉ giảm phí vận chuyển.',
            $subtotal < $voucher->gia_tri_don_toi_thieu => 'Đơn hàng chưa đạt giá trị tối thiểu.',
            default => null,
        };
        if ($error) {
            throw ValidationException::withMessages([($shipping ? 'ma_khuyen_mai_van_chuyen' : 'ma_khuyen_mai') => $error]);
        }

        return $voucher;
    }

    private function discount(object $voucher, int $base): int
    {
        $amount = match ($voucher->loai_giam_gia) {
            'PERCENTAGE' => round($base * $voucher->gia_tri_giam / 100),
            'FIXED_AMOUNT' => $voucher->gia_tri_giam,
        };

        return (int) min($base, $amount, $voucher->muc_giam_toi_da ?? $base);
    }

    private function consume(object $voucher): void
    {
        DB::table('khuyen_mai')->where('id', $voucher->id)
            ->increment('so_lan_da_dung', 1, ['ngay_cap_nhat' => now()->toIso8601String()]);
    }

    public function release(int $id): void
    {
        DB::table('khuyen_mai')->where('id', $id)->where('so_lan_da_dung', '>', 0)
            ->decrement('so_lan_da_dung', 1, ['ngay_cap_nhat' => now()->toIso8601String()]);
    }
}
