<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DeliveryAddress
{
    public function __construct(private GhnShipping $ghn) {}

    public function rules(bool $book = false): array
    {
        $prefix = $book ? 'ghn_' : '';

        return [($book ? 'dia_chi' : 'address') => 'required|string|max:1000'] + ($this->ghn->enabled() ? [
            $prefix.'province_id' => 'required|integer|min:1',
            $prefix.'ward_id' => 'required|integer|min:1',
        ] : [
            // Older clients send only a full street address.
            'tinh_thanh' => 'nullable|required_with:phuong_xa|string|max:255',
            'phuong_xa' => 'nullable|required_with:tinh_thanh|string|max:255',
        ]);
    }

    public function resolve(array $data): array
    {
        $detail = $data['dia_chi'] ?? $data['address'];
        if ($this->ghn->enabled()) {
            $provinceId = (int) ($data['ghn_province_id'] ?? $data['province_id']);
            $wardId = (int) ($data['ghn_ward_id'] ?? $data['ward_id']);
            $area = $this->ghn->areaNames($provinceId, $wardId) + [
                'ghn_province_id' => $provinceId, 'ghn_ward_id' => $wardId,
            ];
        } else {
            $area = ['tinh_thanh' => $data['tinh_thanh'] ?? null, 'phuong_xa' => $data['phuong_xa'] ?? null];
        }

        // Old address book entries may already contain the selected area.
        if ($area['phuong_xa'] && $area['tinh_thanh']) {
            $suffix = preg_quote($area['phuong_xa'], '/').'\s*,\s*'.preg_quote($area['tinh_thanh'], '/');
            $detail = trim(preg_replace('/(?:^|,\s*)'.$suffix.'$/iu', '', $detail));
        }
        $address = ['dia_chi' => $detail] + $area;
        if ($detail === '' || mb_strlen($this->full($address)) > 1000) {
            throw ValidationException::withMessages(['address' => 'Kiểm tra số nhà, tên đường và độ dài địa chỉ (tối đa 1.000 ký tự).']);
        }

        return $address;
    }

    public function full(array $address): string
    {
        return implode(', ', array_filter([$address['dia_chi'], $address['phuong_xa'], $address['tinh_thanh']], 'filled'));
    }

    // Caller owns the transaction. Serialize changes to the customer's default address.
    public function write(int $customerId, ?int $id, ?array $data): void
    {
        DB::table('khach_hang')->where('id', $customerId)->lockForUpdate()->first(['id']);
        $addresses = DB::table('dia_chi_khach_hang')->where('id_khach_hang', $customerId);
        $target = (clone $addresses)->where('id', $id);
        $existing = $id ? $target->first(['tinh_thanh', 'phuong_xa']) : null;
        abort_if($id !== null && ! $existing, 404, 'Không tìm thấy địa chỉ.');

        if ($data === null) {
            $target->delete();

            return;
        }
        if ($existing && ! $this->ghn->enabled()
            && ($existing->tinh_thanh !== $data['tinh_thanh'] || $existing->phuong_xa !== $data['phuong_xa'])) {
            $data['ghn_province_id'] = $data['ghn_ward_id'] = null;
        }
        if ($data['la_mac_dinh']) {
            $addresses->where('la_mac_dinh', true)->update(['la_mac_dinh' => false]);
        }
        if ($existing) {
            $target->update($data);
        } else {
            DB::table('dia_chi_khach_hang')->insert($data + ['id_khach_hang' => $customerId]);
        }
    }
}
