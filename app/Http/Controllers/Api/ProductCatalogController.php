<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StockAvailability;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class ProductCatalogController extends Controller
{
    public function index(): JsonResponse
    {
        $productImage = $this->productImages()
            ->select('url_hinh_anh')
            ->whereColumn('id_san_pham', 'san_pham.id')
            ->limit(1);

        $variants = $this->activeVariants()
            ->select('id_san_pham')
            ->selectRaw('MIN(gia_ban_le) AS price, MAX(gia_ban_le) AS max_price, SUM(available_stock) AS quantity')
            ->groupBy('id_san_pham');

        $sales = DB::table('chi_tiet_don_hang as item')
            ->join('don_hang as orders', 'orders.id', '=', 'item.id_don_hang')
            ->join('bien_the_san_pham as variant', 'variant.id', '=', 'item.id_bien_the')
            ->where('orders.trang_thai', 'DELIVERED')
            ->select('variant.id_san_pham')
            ->selectRaw('SUM(CAST(item.so_luong AS bigint) * item.so_luong_quy_doi) AS sold_quantity')
            ->groupBy('variant.id_san_pham');

        $products = $this->activeProducts()
            ->leftJoin('danh_muc as category', function (JoinClause $join) {
                $join->on('category.id', '=', 'san_pham.id_danh_muc')
                    ->where('category.dang_hoat_dong', true);
            })
            ->leftJoinSub($variants, 'variants', 'variants.id_san_pham', '=', 'san_pham.id')
            ->leftJoinSub($sales, 'sales', 'sales.id_san_pham', '=', 'san_pham.id')
            ->select([
                'san_pham.id',
                'san_pham.ten as name',
                'san_pham.duong_dan as slug',
                'san_pham.thuong_hieu as brand',
                'san_pham.mo_ta',
                'san_pham.mo_ta_ngan',
                'variants.price',
                'variants.max_price',
                'variants.quantity',
                'sales.sold_quantity',
                'category.ten as category_name',
                'category.duong_dan as category_slug',
                'category.thu_tu as category_position',
                'category.url_hinh_anh as category_image_url',
            ])
            ->addSelect(['image_url' => $productImage])
            ->orderBy('san_pham.id')
            ->get()
            ->map(fn ($product) => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'brand' => $product->brand,
                'description' => $this->description($product),
                'price' => $product->price,
                'max_price' => $product->max_price,
                'quantity' => (int) $product->quantity,
                'image_url' => $product->image_url,
                'image_preview_url' => $this->previewUrl($product->image_url),
                'sold_quantity' => $product->sold_quantity ?? 0,
                'category' => $product->category_slug === null ? null : [
                    'name' => $product->category_name,
                    'slug' => $product->category_slug,
                    'position' => $product->category_position,
                    'image_url' => $product->category_image_url,
                    'image_preview_url' => $this->previewUrl($product->category_image_url),
                ],
            ]);

        return response()->json($products);
    }

    public function show(string $productId): JsonResponse
    {
        $product = $this->findActiveProduct($productId, [
            'id',
            'ten as name',
            'mo_ta',
            'mo_ta_ngan',
            'thanh_phan as ingredients',
            'huong_dan_su_dung as usage_instructions',
        ]);

        if ($product === null) {
            return response()->json(['message' => 'Không tìm thấy sản phẩm.'], 404);
        }

        $images = $this->productImages()
            ->where('id_san_pham', $product->id)
            ->get(['id', 'url_hinh_anh as url', 'van_ban_thay_the as alt']);

        $variants = $this->activeVariants()
            ->where('id_san_pham', $product->id)
            ->orderBy('gia_ban_le')
            ->orderBy('id')
            ->get([
                'id',
                'ten_bien_the as name',
                'id_anh_chinh as image_id',
                'don_vi_tinh as unit',
                'gia_ban_le as price',
                'available_stock as stock',
            ]);

        return response()->json([
            'id' => $product->id,
            'name' => $product->name,
            'price' => $variants->first()?->price,
            'short_description' => $product->mo_ta_ngan,
            'description' => $this->description($product),
            'ingredients' => $product->ingredients,
            'usage_instructions' => $product->usage_instructions,
            'image_url' => $images->first()?->url,
            'images' => $images,
            'variants' => $variants,
        ]);
    }

    public function reviews(string $productId): JsonResponse
    {
        $product = $this->findActiveProduct($productId, ['id']);

        if ($product === null) {
            return response()->json(['message' => 'Không tìm thấy sản phẩm.'], 404);
        }

        $reviews = DB::table('danh_gia')
            ->where('id_san_pham', $product->id)
            ->where('trang_thai', true)
            ->orderByDesc('ngay_tao')
            ->orderByDesc('id')
            ->paginate(10, [
                'id',
                'so_sao as rating',
                'noi_dung as content',
                'ngay_tao as created_at',
            ]);

        return response()->json($reviews);
    }

    private function findActiveProduct(string $productId, array $columns): ?object
    {
        $id = filter_var($productId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        if ($id === false) {
            return null;
        }

        return $this->activeProducts()->where('id', $id)->first($columns);
    }

    private function description(object $product): ?string
    {
        return filled($product->mo_ta) ? $product->mo_ta : $product->mo_ta_ngan;
    }

    private function previewUrl(?string $url): ?string
    {
        if ($url === null || ! str_starts_with($url, '/image/')) {
            return null;
        }

        $path = 'image/catalog-previews/'.hash('sha256', $url).'.jpg';

        return is_file(public_path($path)) ? '/'.$path : null;
    }

    private function activeProducts(): Builder
    {
        return DB::table('san_pham')->where('san_pham.dang_hoat_dong', true);
    }

    private function activeVariants(): Builder
    {
        return DB::query()->fromSub(StockAvailability::variants()->where('v.dang_hoat_dong', true), 'active_variants');
    }

    private function productImages(): Builder
    {
        return DB::table('hinh_anh_san_pham')
            ->orderByDesc('la_anh_chinh')
            ->orderBy('thu_tu')
            ->orderBy('id');
    }
}
