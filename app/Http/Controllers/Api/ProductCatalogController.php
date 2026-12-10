<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\Query\Builder;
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
            ->selectRaw('MIN(gia_ban_le) AS price, SUM(so_luong_ton) AS quantity')
            ->groupBy('id_san_pham');

        $products = $this->activeProducts()
            ->leftJoinSub($variants, 'variants', 'variants.id_san_pham', '=', 'san_pham.id')
            ->select('san_pham.id', 'san_pham.ten as name', 'variants.price', 'variants.quantity')
            ->addSelect(['image_url' => $productImage])
            ->orderBy('san_pham.id')
            ->get();

        return response()->json($products);
    }

    public function show(string $productId): JsonResponse
    {
        $id = filter_var($productId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        if ($id === false) {
            return response()->json(['message' => 'Không tìm thấy sản phẩm.'], 404);
        }

        $product = $this->activeProducts()
            ->where('id', $id)
            ->first(['id', 'ten as name', 'mo_ta', 'mo_ta_ngan']);

        if ($product === null) {
            return response()->json(['message' => 'Không tìm thấy sản phẩm.'], 404);
        }

        $images = $this->productImages()
            ->where('id_san_pham', $id)
            ->get(['url_hinh_anh as url', 'van_ban_thay_the as alt']);

        $variants = $this->activeVariants()
            ->where('id_san_pham', $id)
            ->orderBy('gia_ban_le')
            ->orderBy('id')
            ->get([
                'id',
                'ten_bien_the as name',
                'don_vi_tinh as unit',
                'gia_ban_le as price',
                'so_luong_ton as stock',
            ]);

        return response()->json([
            'id' => $product->id,
            'name' => $product->name,
            'price' => $variants->first()?->price,
            'description' => filled($product->mo_ta) ? $product->mo_ta : $product->mo_ta_ngan,
            'image_url' => $images->first()?->url,
            'images' => $images,
            'variants' => $variants,
        ]);
    }

    private function activeProducts(): Builder
    {
        return DB::table('san_pham')->where('san_pham.dang_hoat_dong', true);
    }

    private function activeVariants(): Builder
    {
        return DB::table('bien_the_san_pham')->where('dang_hoat_dong', true);
    }

    private function productImages(): Builder
    {
        return DB::table('hinh_anh_san_pham')
            ->orderByDesc('la_anh_chinh')
            ->orderBy('thu_tu')
            ->orderBy('id');
    }
}
