<?php

namespace App\Http\Controllers\Api\Admin;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class ProductImageController
{
    public function upload(Request $request, string $id)
    {
        $data = $request->validate([
            'images' => ['required', 'array', 'min:1', 'max:6'],
            'images.*' => ['required', 'file', 'max:5120', 'image', 'mimes:jpg,jpeg,png,webp', 'dimensions:max_width=8192,max_height=8192'],
        ], [
            'images.*.max' => 'Mỗi ảnh tối đa 5 MB.',
            'images.*.image' => 'Tệp tải lên phải là ảnh.',
            'images.*.mimes' => 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.',
            'images.*.dimensions' => 'Kích thước tối đa là 8192 × 8192 pixel.',
        ]);

        $paths = [];
        try {
            foreach ($data['images'] as $file) {
                $path = $file->store('products', 'public');
                abort_unless($path, 500, 'Không thể lưu tệp ảnh.');
                $paths[] = $path;
            }
            DB::transaction(function () use ($id, $paths) {
                $product = DB::table('san_pham')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
                $images = DB::table('hinh_anh_san_pham')->where('id_san_pham', $id);
                $order = (int) $images->max('thu_tu');
                $primary = ! $images->exists();
                foreach ($paths as $path) {
                    DB::table('hinh_anh_san_pham')->insert([
                        'id_san_pham' => $id,
                        'url_hinh_anh' => '/storage/'.$path,
                        'van_ban_thay_the' => $product->ten,
                        'la_anh_chinh' => $primary,
                        'thu_tu' => ++$order,
                    ]);
                    $primary = false;
                }
            });
        } catch (Throwable $error) {
            Storage::disk('public')->delete($paths);
            throw $error;
        }

        return response()->json(['uploaded' => count($paths)], 201);
    }

    public function reorder(Request $request, string $id)
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'list'],
            'ids.*' => ['required', 'integer', 'min:1', 'distinct'],
        ]);
        DB::transaction(function () use ($id, $data) {
            DB::table('san_pham')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $images = DB::table('hinh_anh_san_pham')->where('id_san_pham', $id);
            $current = $images->orderBy('id')->lockForUpdate()->pluck('id');
            if ($current->all() !== collect($data['ids'])->map(fn ($item) => (int) $item)->sort()->values()->all()) {
                throw ValidationException::withMessages(['ids' => 'Danh sách ảnh đã thay đổi. Vui lòng tải lại.']);
            }
            foreach ($data['ids'] as $index => $imageId) {
                DB::table('hinh_anh_san_pham')->where('id', $imageId)->update(['thu_tu' => $index + 1]);
            }
        });

        return response()->noContent();
    }
}
