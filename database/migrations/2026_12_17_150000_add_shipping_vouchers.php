<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('khuyen_mai', function (Blueprint $table) {
            $table->enum('pham_vi_ap_dung', ['ORDER', 'SHIPPING'])->default('ORDER');
        });

        // Inline REFERENCES also preserves SQLite's generated tong_tien without rebuilding the table.
        DB::statement('ALTER TABLE don_hang ADD COLUMN id_khuyen_mai_van_chuyen BIGINT REFERENCES khuyen_mai(id) ON DELETE RESTRICT');
        Schema::table('don_hang', function (Blueprint $table) {
            $table->index('id_khuyen_mai_van_chuyen');
            $table->string('ma_khuyen_mai_van_chuyen', 50)->nullable();
            // phi_van_chuyen remains the net fee used by tong_tien, invoices and payments.
            $table->bigInteger('tien_giam_van_chuyen')->default(0);
        });
    }

    public function down(): void
    {
        if (DB::table('khuyen_mai')->where('pham_vi_ap_dung', 'SHIPPING')->exists()
            || DB::table('don_hang')->whereNotNull('id_khuyen_mai_van_chuyen')->exists()) {
            throw new LogicException('Không thể gỡ khi còn mã hoặc lịch sử giảm phí vận chuyển.');
        }
        Schema::table('don_hang', function (Blueprint $table) {
            $table->dropIndex(['id_khuyen_mai_van_chuyen']);
            $table->dropColumn(['id_khuyen_mai_van_chuyen', 'ma_khuyen_mai_van_chuyen', 'tien_giam_van_chuyen']);
        });
        Schema::table('khuyen_mai', fn (Blueprint $table) => $table->dropColumn('pham_vi_ap_dung'));
    }
};
