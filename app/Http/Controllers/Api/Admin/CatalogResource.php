<?php

namespace App\Http\Controllers\Api\Admin;

use Illuminate\Validation\Rule;

enum CatalogResource: string
{
    case Category = 'danh-muc';
    case Product = 'san-pham';
    case Variant = 'bien-the';
    case Image = 'hinh-anh';

    public function table(): string
    {
        return match ($this) {
            self::Category => 'danh_muc',
            self::Product => 'san_pham',
            self::Variant => 'bien_the_san_pham',
            self::Image => 'hinh_anh_san_pham',
        };
    }

    public function parentField(): string
    {
        return match ($this) {
            self::Category => 'id_danh_muc_cha',
            self::Product => 'id_danh_muc',
            self::Variant, self::Image => 'id_san_pham',
        };
    }

    public function rules(?int $id): array
    {
        $required = $id === null ? ['required'] : ['sometimes', 'required'];
        $name = [...$required, 'string', 'max:255'];
        $text = ['nullable', 'string'];
        $shortText = [...$text, 'max:255'];
        $flag = ['sometimes', 'required', 'boolean'];
        $order = ['sometimes', 'required', 'integer', 'between:0,2147483647'];
        $positiveNumber = ['nullable', 'numeric', 'gt:0'];
        $imageUrl = [
            'string', 'max:2048',
            Rule::anyOf([['starts_with:/image/,/storage/'], ['url:http,https']]),
        ];
        $slug = Rule::unique($this->table(), 'duong_dan');
        $sku = Rule::unique('bien_the_san_pham', 'ma_sku');

        if ($id !== null) {
            $slug->ignore($id);
            $sku->ignore($id);
        }

        $product = $id === null
            ? ['bail', 'required', 'integer', 'min:1', Rule::exists('san_pham', 'id')]
            : ['missing'];

        return match ($this) {
            self::Category => [
                'id_danh_muc_cha' => ['bail', 'nullable', 'integer', 'min:1', Rule::exists('danh_muc', 'id')],
                'ten' => $name,
                'duong_dan' => [...$name, 'alpha_dash:ascii', $slug],
                'mo_ta' => $text,
                'url_hinh_anh' => ['nullable', ...$imageUrl],
                'thu_tu' => $order,
                'dang_hoat_dong' => $flag,
            ],
            self::Product => [
                'id_danh_muc' => ['bail', ...$required, 'integer', 'min:1', Rule::exists('danh_muc', 'id')],
                'ten' => $name,
                'duong_dan' => [...$name, 'alpha_dash:ascii', $slug],
                'mo_ta_ngan' => $text,
                'mo_ta' => $text,
                'thanh_phan' => $text,
                'huong_dan_su_dung' => $text,
                'thuong_hieu' => $shortText,
                'noi_bat' => $flag,
                'dang_hoat_dong' => $flag,
            ],
            self::Variant => [
                'id_san_pham' => $product,
                'id_anh_chinh' => ['sometimes', 'nullable', 'integer', 'min:1'],
                'ma_sku' => [...$name, $sku],
                'ten_bien_the' => $name,
                'don_vi_tinh' => $name,
                'huong_vi' => $shortText,
                'khoi_luong_gram' => $positiveNumber,
                'the_tich_ml' => $positiveNumber,
                'quy_cach_dong_goi' => $shortText,
                'so_luong_dong_goi' => ['sometimes', 'required', 'integer', 'between:1,2147483647'],
                'gia_ban_le' => [...$required, 'numeric', 'gt:0'],
                'gia_khuyen_mai' => ['nullable', 'numeric', 'min:0'],
                'gia_ban_le_chua_vat' => ['nullable', 'numeric', 'min:0'],
                'gia_thung' => $positiveNumber,
                'so_luong_ton' => ['missing'],
                'nguong_ton_thap' => $order,
                'dang_hoat_dong' => $flag,
            ],
            self::Image => [
                'id_san_pham' => $product,
                'url_hinh_anh' => [...$required, ...$imageUrl],
                'van_ban_thay_the' => $shortText,
                'la_anh_chinh' => $flag,
                'thu_tu' => $order,
            ],
        };
    }
}
