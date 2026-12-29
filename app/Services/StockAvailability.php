<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class StockAvailability
{
    public static function today(): string
    {
        return today('Asia/Ho_Chi_Minh')->toDateString();
    }

    public static function usableLots(): Builder
    {
        return DB::table('lo_hang')->where('han_su_dung', '>=', self::today())
            ->where('so_luong_con_lai', '>', 0);
    }

    // Keep the lot sum in a scalar subquery so checkout can still lock the variant rows.
    public static function variants(array $columns = ['v.*']): Builder
    {
        $lots = self::usableLots()->whereColumn('id_bien_the', 'v.id')
            ->selectRaw('COALESCE(SUM(so_luong_con_lai), 0)');
        $least = DB::getDriverName() === 'sqlite' ? 'MIN' : 'LEAST';

        return DB::table('bien_the_san_pham as v')->select($columns)
            ->selectRaw("$least(v.so_luong_ton, (".$lots->toSql().')) as available_stock', $lots->getBindings());
    }
}
