<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE bien_the_san_pham ADD COLUMN id_anh_chinh BIGINT REFERENCES hinh_anh_san_pham(id) ON DELETE SET NULL');
        DB::statement('CREATE INDEX bien_the_anh_chinh_idx ON bien_the_san_pham (id_anh_chinh)');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX bien_the_anh_chinh_idx');
        DB::statement('ALTER TABLE bien_the_san_pham DROP COLUMN id_anh_chinh');
    }
};
