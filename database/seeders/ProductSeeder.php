<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Nạp 43 sản phẩm từ database/seed_data/products.json
 * (bảng giá "San_pham_DT_Food_10_26.xlsx" trong Drive SP/Chi tiết)
 * vào các bảng danh_muc, san_pham, bien_the_san_pham, hinh_anh_san_pham.
 *
 * An toàn khi chạy lại: bỏ qua nếu san_pham đã có dữ liệu.
 */
class ProductSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $path = database_path('seed_data/products.json');

        if (!is_file($path)) {
            $this->command?->warn('Không tìm thấy products.json, bỏ qua seed sản phẩm.');

            return;
        }

        $products = json_decode((string) file_get_contents($path), true);

        if (!is_array($products) || $products === []) {
            $this->command?->warn('products.json rỗng hoặc không hợp lệ, bỏ qua seed sản phẩm.');

            return;
        }

        if (DB::table('san_pham')->exists()) {
            return;
        }

        $now = now()->toDateTimeString();
        $categoryIds = [];

        foreach ($products as $product) {
            $category = trim((string) ($product['category'] ?? ''));

            if ($category === '' || isset($categoryIds[$category])) {
                continue;
            }

            $slug = Str::slug($category) ?: 'danh-muc-' . (count($categoryIds) + 1);

            while (DB::table('danh_muc')->where('duong_dan', $slug)->exists()) {
                $slug .= '-' . (count($categoryIds) + 1);
            }

            $categoryIds[$category] = DB::table('danh_muc')->insertGetId([
                'ten' => $category,
                'duong_dan' => $slug,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        foreach ($products as $product) {
            $category = trim((string) ($product['category'] ?? ''));
            $spec = trim((string) ($product['spec'] ?? ''));
            $description = (string) ($product['description'] ?? '');

            $sanPhamId = DB::table('san_pham')->insertGetId([
                'id_danh_muc' => $categoryIds[$category] ?? null,
                'ten' => (string) $product['name'],
                'mo_ta' => $description !== '' ? $description : null,
                'mo_ta_ngan' => Str::before($description, "\n") ?: null,
                'dang_hoat_dong' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table('bien_the_san_pham')->insert([
                'id_san_pham' => $sanPhamId,
                'ma_sku' => (string) $product['sku'],
                'ten_bien_the' => $spec !== '' ? $spec : 'Lẻ',
                'don_vi_tinh' => $spec !== '' ? $spec : null,
                'so_luong_dong_goi' => 1,
                'gia_ban_le' => $product['price'],
                'so_luong_ton' => (int) ($product['stock'] ?? 0),
                'dang_hoat_dong' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            if (!empty($product['image'])) {
                DB::table('hinh_anh_san_pham')->insert([
                    'id_san_pham' => $sanPhamId,
                    'url_hinh_anh' => (string) $product['image'],
                    'van_ban_thay_the' => (string) $product['name'],
                    'la_anh_chinh' => true,
                    'thu_tu' => 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        $this->command?->info('Đã seed ' . count($products) . ' sản phẩm DT Food.');
    }
}
