<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\StockAvailability;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class CatalogController extends Controller
{
    public function index(Request $request, CatalogResource $resource): JsonResponse
    {
        $parent = $resource->parentField();
        $filters = $request->validate([
            $parent => ['sometimes', 'required', 'integer', 'min:1'],
            'q' => ['nullable', 'string', 'max:255'],
            'active' => ['sometimes', 'in:0,1'],
            'include_variants' => ['sometimes', 'boolean'],
            'page' => ['sometimes', 'required', 'integer', 'between:1,2147483647'],
            'per_page' => ['sometimes', 'required', 'integer', 'between:1,100'],
        ]);

        $table = $resource->table();
        $query = $resource === CatalogResource::Variant
            ? DB::query()->fromSub(StockAvailability::variants(), $table)
            : DB::table($table)->select($table.'.*');
        $searchColumns = match ($resource) {
            CatalogResource::Category => ['ten', 'duong_dan'],
            CatalogResource::Product => ['ten', 'duong_dan', 'thuong_hieu'],
            CatalogResource::Variant => ['ten_bien_the', 'ma_sku'],
            CatalogResource::Image => ['url_hinh_anh', 'van_ban_thay_the'],
        };
        if ($resource === CatalogResource::Product) {
            $photos = DB::table('hinh_anh_san_pham')->select('url_hinh_anh')
                ->whereColumn('id_san_pham', 'san_pham.id')->orderByDesc('la_anh_chinh')->orderBy('thu_tu')->orderBy('id')->limit(1);
            $prices = DB::table('bien_the_san_pham')->selectRaw('MIN(gia_ban_le)')
                ->whereColumn('id_san_pham', 'san_pham.id')->where('dang_hoat_dong', true);
            $query->leftJoin('danh_muc', 'danh_muc.id', '=', 'san_pham.id_danh_muc')
                ->addSelect('danh_muc.ten as category_name')->addSelect(['image_url' => $photos, 'price' => $prices]);
        }
        if ($resource !== CatalogResource::Image && isset($filters['active'])) {
            $query->where($table.'.dang_hoat_dong', $filters['active'] === '1' || $filters['active'] === 1);
        }
        if (filled($filters['q'] ?? null)) {
            $query->where(function (Builder $query) use ($table, $searchColumns, $filters, $resource) {
                foreach ($searchColumns as $column) {
                    $query->orWhereLike($table.'.'.$column, '%'.$filters['q'].'%');
                }
                if ($resource === CatalogResource::Product) {
                    $query->orWhereExists(DB::table('bien_the_san_pham')
                        ->whereColumn('id_san_pham', 'san_pham.id')->whereLike('ma_sku', '%'.$filters['q'].'%'));
                }
            });
        }

        $records = $query
            ->when(isset($filters[$parent]), fn (Builder $query) => $query->where($parent, $filters[$parent]))
            ->orderBy($table.'.id')
            ->paginate($filters['per_page'] ?? 25)
            ->appends($request->only([$parent, 'per_page', 'q', 'active', 'include_variants']));

        if ($resource === CatalogResource::Product && $request->boolean('include_variants')) {
            $ids = $records->getCollection()->pluck('id');
            $variants = StockAvailability::variants()->whereIn('v.id_san_pham', $ids)
                ->orderBy('v.id')->get()->groupBy('id_san_pham');
            foreach ($records as $record) {
                $record->variants = $variants->get($record->id, []);
            }

            return response()->json($records->toArray() + ['summary' => $this->productSummary()]);
        }

        return response()->json($records);
    }

    private function productSummary(): array
    {
        $products = DB::table('san_pham')->selectRaw('COUNT(*) as total, COUNT(CASE WHEN dang_hoat_dong THEN 1 END) as visible')->first();
        $stock = StockAvailability::variants(['v.nguong_ton_thap'])
            ->join('san_pham as p', 'p.id', '=', 'v.id_san_pham')
            ->where('p.dang_hoat_dong', true)->where('v.dang_hoat_dong', true);
        $low = DB::query()->fromSub($stock, 'stock')->where('available_stock', '>', 0)
            ->whereColumn('available_stock', '<=', 'nguong_ton_thap')->count();
        $expiring = StockAvailability::usableLots()
            ->where('han_su_dung', '<', today('Asia/Ho_Chi_Minh')->addDays(30)->toDateString())->count();

        return ['total' => $products->total, 'visible' => $products->visible, 'low' => $low, 'expiring' => $expiring];
    }

    public function show(CatalogResource $resource, string $id): JsonResponse
    {
        $record = $this->find($this->record($resource, $id));
        if ($resource === CatalogResource::Product) {
            $record->variants = StockAvailability::variants()->where('v.id_san_pham', $id)->orderBy('v.id')->get();
            $record->images = DB::table('hinh_anh_san_pham')->where('id_san_pham', $id)
                ->orderBy('thu_tu')->orderBy('id')->get();
            $record->lots = DB::table('lo_hang')->whereIn('id_bien_the', $record->variants->pluck('id'))
                ->where('so_luong_con_lai', '>', 0)->orderBy('han_su_dung')->orderBy('id')
                ->get(['id', 'id_bien_the', 'ma_lo', 'so_luong_con_lai', 'han_su_dung']);
            $record->today = StockAvailability::today();
        }

        return response()->json($record);
    }

    public function store(Request $request, CatalogResource $resource): JsonResponse
    {
        $data = $request->validate($resource->rules(null));

        try {
            $record = DB::transaction(function () use ($resource, $data) {
                if ($resource === CatalogResource::Variant && isset($data['id_anh_chinh'])) {
                    $this->validateVariantImage($data['id_san_pham'], $data['id_anh_chinh']);
                }
                if ($resource === CatalogResource::Image && ($data['la_anh_chinh'] ?? false)) {
                    $this->clearPrimaryImage((int) $data['id_san_pham']);
                }

                $id = DB::table($resource->table())->insertGetId($data);

                return DB::table($resource->table())->where('id', $id)->first();
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['record' => 'Đường dẫn hoặc mã SKU đã tồn tại.']);
        }

        return response()->json($record, 201);
    }

    public function update(Request $request, CatalogResource $resource, string $id): JsonResponse
    {
        $query = $this->record($resource, $id);
        $existing = $this->find(clone $query);
        $data = $request->validate($resource->rules((int) $existing->id));

        if ($data === []) {
            return response()->json($existing);
        }

        try {
            $record = DB::transaction(function () use ($resource, $query, $existing, $data) {
                if ($resource === CatalogResource::Variant && isset($data['id_anh_chinh'])) {
                    $this->validateVariantImage($existing->id_san_pham, $data['id_anh_chinh']);
                }
                if ($resource === CatalogResource::Category && isset($data['id_danh_muc_cha'])) {
                    $this->validateCategoryParent((int) $existing->id, (int) $data['id_danh_muc_cha']);
                }

                if ($resource !== CatalogResource::Image) {
                    $data['ngay_cap_nhat'] = now();
                } elseif ($data['la_anh_chinh'] ?? false) {
                    $this->clearPrimaryImage((int) $existing->id_san_pham);
                }

                abort_if($query->update($data) === 0, 404, 'Không tìm thấy bản ghi.');

                return $query->first();
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['record' => 'Đường dẫn hoặc mã SKU đã tồn tại.']);
        }

        return response()->json($record);
    }

    public function destroy(CatalogResource $resource, string $id): Response
    {
        $query = $this->record($resource, $id);

        $affected = $resource === CatalogResource::Image
            ? $query->delete()
            : $query->update(['dang_hoat_dong' => false, 'ngay_cap_nhat' => now()]);

        abort_if($affected === 0, 404, 'Không tìm thấy bản ghi.');

        return response()->noContent();
    }

    private function record(CatalogResource $resource, string $id): Builder
    {
        $key = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        abort_if($key === false, 404, 'Không tìm thấy bản ghi.');

        return DB::table($resource->table())->where('id', $key);
    }

    private function find(Builder $query): object
    {
        $record = $query->first();
        abort_if($record === null, 404, 'Không tìm thấy bản ghi.');

        return $record;
    }

    private function validateCategoryParent(int $id, int $parentId): void
    {
        // Serialize writes to the hierarchy so two concurrent moves cannot create a cycle.
        DB::statement('LOCK TABLE danh_muc IN SHARE ROW EXCLUSIVE MODE');

        $ancestor = DB::selectOne(
            'WITH RECURSIVE ancestors AS (
                SELECT id, id_danh_muc_cha FROM danh_muc WHERE id = ?
                UNION
                SELECT parent.id, parent.id_danh_muc_cha
                FROM danh_muc AS parent JOIN ancestors ON parent.id = ancestors.id_danh_muc_cha
            )
            SELECT id FROM ancestors WHERE id = ?',
            [$parentId, $id]
        );

        if ($ancestor !== null) {
            throw ValidationException::withMessages([
                'id_danh_muc_cha' => 'Danh mục cha không thể là chính nó hoặc danh mục con của nó.',
            ]);
        }
    }

    private function validateVariantImage(int $productId, int $imageId): void
    {
        $image = DB::table('hinh_anh_san_pham')->where('id_san_pham', $productId)
            ->where('id', $imageId)->sharedLock()->first(['id']);
        if (! $image) {
            throw ValidationException::withMessages(['id_anh_chinh' => 'Hãy chọn ảnh thuộc sản phẩm này.']);
        }
    }

    private function clearPrimaryImage(int $productId): void
    {
        DB::table('san_pham')->where('id', $productId)->lockForUpdate()->first(['id']);

        DB::table('hinh_anh_san_pham')
            ->where('id_san_pham', $productId)
            ->where('la_anh_chinh', true)
            ->update(['la_anh_chinh' => false]);
    }
}
