<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StoreCart
{
    public function ownedOrder(Request $request, string $code, array $fields = ['id', 'ma_don_hang', 'phuong_thuc_thanh_toan']): object
    {
        $customer = $this->customer($request);
        $order = DB::table('don_hang')->where('ma_don_hang', $code)->first([...$fields, 'id_khach_hang']);
        abort_unless($order && (
            ($customer && $order->id_khach_hang === $customer->id)
            || ($order->id_khach_hang === null && $request->session()->has('store.orders.'.$code))
        ), 404, 'Không tìm thấy đơn hàng.');
        unset($order->id_khach_hang);

        return $order;
    }

    public function customer(Request $request): ?object
    {
        $id = $request->session()->get('store.customer_id');
        if ($id === null) {
            return null;
        }

        return DB::table('khach_hang')->where('id', $id)->where('dang_hoat_dong', true)
            ->first(['id', 'ho_ten', 'email', 'so_dien_thoai', 'diem_tich_luy']);
    }

    public function cartId(int $customerId): int
    {
        DB::table('gio_hang')->insertOrIgnore(['id_khach_hang' => $customerId]);

        return DB::table('gio_hang')->where('id_khach_hang', $customerId)->lockForUpdate()->value('id');
    }

    public function storedItems(Request $request, ?object $customer, ?int $cartId = null): Collection
    {
        if ($customer === null) {
            return collect($request->session()->get('store.cart', []));
        }

        $cartId ??= DB::table('gio_hang')->where('id_khach_hang', $customer->id)->value('id');

        return $cartId === null ? collect() : DB::table('chi_tiet_gio_hang')
            ->where('id_gio_hang', $cartId)->orderBy('id')
            ->get(['id_bien_the as variant_id', 'don_vi_tinh as unit', 'so_luong as quantity'])
            ->map(fn ($item) => (array) $item)
            ->keyBy(fn ($item) => $this->key($item['variant_id'], $item['unit']));
    }

    public function present(Collection $items, bool $lock = false): Collection
    {
        $variants = $this->variants($items->pluck('variant_id'), $lock);

        return $items->map(function (array $item) use ($variants) {
            $variant = $variants->get($item['variant_id']);
            $caseSize = 0;
            if ($item['unit'] === 'THUNG' && preg_match('/^\s*([1-9][0-9]{0,8})\b/u', $variant->quy_cach_dong_goi ?? '', $matches)) {
                $caseSize = (int) $matches[1];
            }
            $factor = $item['unit'] === 'THUNG' ? $caseSize : 1;
            $price = $item['unit'] === 'THUNG' ? $variant?->gia_thung : $variant?->gia_ban_le;
            $stock = $variant?->available && $factor > 0 && $price !== null
                ? intdiv((int) $variant->available_stock, $factor) : 0;

            return $item + [
                'key' => $this->key($item['variant_id'], $item['unit']),
                'name' => $variant?->name,
                'variant' => $variant?->ten_bien_the,
                'slug' => $variant?->slug,
                'sku' => $variant?->ma_sku,
                'label' => $item['unit'] === 'THUNG' ? 'Thùng' : $variant?->don_vi_tinh,
                'image_url' => $variant?->image_url,
                'price' => $price === null ? null : (int) round((float) $price),
                'stock' => $stock,
                'factor' => $factor,
                'weight_grams' => (float) $variant?->khoi_luong_gram,
                'subtotal' => $price === null ? 0 : $item['quantity'] * (int) round((float) $price),
            ];
        });
    }

    public function write(Request $request, ?object $customer, ?int $cartId, array $item): void
    {
        $key = $this->key($item['variant_id'], $item['unit']);
        if ($customer === null) {
            $items = $this->storedItems($request, null);
            if ($item['quantity'] === 0) {
                $items->forget($key);
            } else {
                $items->put($key, $item);
            }
            $request->session()->put('store.cart', $items->all());

            return;
        }

        $identity = ['id_gio_hang' => $cartId, 'id_bien_the' => $item['variant_id'], 'don_vi_tinh' => $item['unit']];
        if ($item['quantity'] === 0) {
            DB::table('chi_tiet_gio_hang')->where($identity)->delete();
        } else {
            DB::table('chi_tiet_gio_hang')->upsert(
                [$identity + ['so_luong' => $item['quantity'], 'ngay_cap_nhat' => now()]],
                array_keys($identity),
                ['so_luong', 'ngay_cap_nhat']
            );
        }
        DB::table('gio_hang')->where('id', $cartId)->update(['ngay_cap_nhat' => now()]);
    }

    public function checkStock(Collection $lines): void
    {
        foreach ($lines as $item) {
            if ($item['quantity'] > $item['stock']) {
                throw ValidationException::withMessages(['items' => ($item['name'] ?? 'Sản phẩm').' không đủ tồn kho.']);
            }
        }
    }

    private function variants(Collection $ids, bool $lock): Collection
    {
        if ($ids->isEmpty()) {
            return collect();
        }

        $images = DB::table('hinh_anh_san_pham')->select('url_hinh_anh')->whereColumn('id_san_pham', 'p.id')
            ->orderByDesc('la_anh_chinh')->orderBy('thu_tu')->orderBy('id')->limit(1);
        $stock = DB::table('lo_hang')->selectRaw('COALESCE(SUM(so_luong_con_lai), 0)')
            ->whereColumn('id_bien_the', 'v.id')->where('han_su_dung', '>=', today('Asia/Ho_Chi_Minh')->toDateString());

        return DB::table('bien_the_san_pham as v')->join('san_pham as p', 'p.id', '=', 'v.id_san_pham')
            ->whereIn('v.id', $ids->unique()->values()->all())->orderBy('v.id')
            ->select('v.id', 'v.ten_bien_the', 'v.ma_sku', 'v.don_vi_tinh', 'v.gia_ban_le', 'v.gia_thung', 'v.khoi_luong_gram', 'v.quy_cach_dong_goi', 'p.ten as name', 'p.duong_dan as slug')
            ->selectRaw('(p.dang_hoat_dong AND v.dang_hoat_dong) as available')
            ->selectRaw('LEAST(v.so_luong_ton, ('.$stock->toSql().')) as available_stock', $stock->getBindings())
            ->addSelect(['image_url' => $images])
            ->when($lock, fn (Builder $query) => $query->lock('FOR UPDATE OF v, p'))
            ->get()->keyBy('id');
    }

    private function key(int $variant, string $unit): string
    {
        return $variant.':'.$unit;
    }
}
