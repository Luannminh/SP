<?php

namespace App\Http\Controllers\Api;

use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class BannerController
{
    private function ordered(): Builder
    {
        return DB::table('banners')->orderBy('position')->orderBy('banners.id');
    }

    public function storefront()
    {
        return $this->ordered()->where('active', true)
            ->leftJoin('danh_muc as c', fn ($join) => $join->on('c.id', '=', 'banners.category_id')->where('c.dang_hoat_dong', true))
            ->get(['banners.id', 'title', 'description', 'image', 'alt', 'artwork', 'button', 'c.duong_dan as category']);
    }

    public function index(): array
    {
        return [
            'banners' => $this->ordered()->get(),
            'categories' => DB::table('danh_muc')->where('dang_hoat_dong', true)->orderBy('ten')->get(['id', 'ten']),
        ];
    }

    public function save(Request $request, ?string $id = null)
    {
        $required = $id ? ['sometimes', 'required'] : ['required'];
        $data = $request->validate([
            'title' => [...$required, 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
            'alt' => ['nullable', 'string', 'max:255'],
            'artwork' => ['sometimes', 'required', 'boolean'],
            'button' => ['nullable', 'string', 'max:40'],
            'category_id' => ['nullable', 'integer', Rule::exists('danh_muc', 'id')->where('dang_hoat_dong', true)],
            'active' => ['sometimes', 'required', 'boolean'],
            'image' => [...$required, 'file', 'max:5120', 'image', 'mimes:jpg,jpeg,png,webp', 'dimensions:max_width=8192,max_height=8192'],
        ], [
            'title.required' => 'Vui lòng nhập tiêu đề banner.',
            'category_id.exists' => 'Vui lòng chọn danh mục đang hiển thị.',
            'image.required' => 'Vui lòng chọn ảnh banner.',
            'image.max' => 'Ảnh banner tối đa 5 MB.',
            'image.image' => 'Tệp tải lên phải là ảnh.',
            'image.mimes' => 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.',
            'image.dimensions' => 'Kích thước tối đa là 8192 × 8192 pixel.',
        ]);

        $path = null;
        if (isset($data['image'])) {
            $path = $data['image']->store('banners', 'public');
            abort_unless($path, 500, 'Không thể lưu ảnh banner.');
            $data['image'] = '/storage/'.$path;
        }

        try {
            [$banner, $oldImage] = DB::transaction(function () use ($data, $id) {
                if ($id) {
                    $query = DB::table('banners')->where('id', $id);
                    $current = (clone $query)->lockForUpdate()->first() ?? abort(404, 'Không tìm thấy banner.');
                    if ($data) {
                        $query->update($data);
                    }

                    return [$query->first(), isset($data['image']) ? $current->image : null];
                }

                $data['position'] = DB::table('banners')->max('position') + 1;
                $newId = DB::table('banners')->insertGetId($data);

                return [DB::table('banners')->find($newId), null];
            });
        } catch (Throwable $error) {
            if ($path) {
                Storage::disk('public')->delete($path);
            }
            throw $error;
        }

        $this->removeUpload($oldImage);

        return response()->json($banner, $id ? 200 : 201);
    }

    public function reorder(Request $request)
    {
        $ids = $request->validate([
            'ids' => ['required', 'array', 'list'],
            'ids.*' => ['required', 'integer', 'distinct', 'min:1'],
        ])['ids'];
        DB::transaction(function () use ($ids) {
            $current = DB::table('banners')->orderBy('id')->lockForUpdate()->pluck('id');
            if ($current->all() !== collect($ids)->map(fn ($id) => (int) $id)->sort()->values()->all()) {
                throw ValidationException::withMessages(['ids' => 'Danh sách banner đã thay đổi. Vui lòng tải lại.']);
            }
            foreach ($ids as $index => $id) {
                DB::table('banners')->where('id', $id)->update(['position' => $index + 1]);
            }
        });

        return response()->noContent();
    }

    public function destroy(string $id)
    {
        $image = DB::transaction(function () use ($id) {
            $query = DB::table('banners')->where('id', $id);
            $banner = (clone $query)->lockForUpdate()->first() ?? abort(404, 'Không tìm thấy banner.');
            $query->delete();

            return $banner->image;
        });
        $this->removeUpload($image);

        return response()->noContent();
    }

    private function removeUpload(?string $url): void
    {
        if ($url && preg_match('#^/storage/banners/[a-zA-Z0-9]{40}\.(jpg|jpeg|png|webp)$#D', $url)) {
            Storage::disk('public')->delete(substr($url, strlen('/storage/')));
        }
    }
}
