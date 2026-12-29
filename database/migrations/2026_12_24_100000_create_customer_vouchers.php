<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('khuyen_mai', function (Blueprint $table) {
            $table->boolean('hien_thi_tai_khoan')->default(false);
        });
        Schema::create('voucher_da_luu', function (Blueprint $table) {
            $table->foreignId('id_khach_hang')->constrained('khach_hang')->cascadeOnDelete();
            $table->foreignId('id_khuyen_mai')->constrained('khuyen_mai')->cascadeOnDelete();
            $table->string('ma_da_luu', 50);
            $table->primary(['id_khach_hang', 'id_khuyen_mai']);
            $table->index('id_khuyen_mai');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('voucher_da_luu');
        Schema::table('khuyen_mai', fn (Blueprint $table) => $table->dropColumn('hien_thi_tai_khoan'));
    }
};
