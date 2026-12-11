<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Bảng danh mục + sản phẩm + biến thể + hình ảnh cho trang bán hàng.
 *
 * Nhóm có thể đã tạo sẵn các bảng này thủ công trên PostgreSQL
 * (xem database/sql/*.sql và controller App\Http\Controllers\Api\
 * ProductCatalogController), nên mỗi bảng chỉ được tạo khi chưa tồn tại
 * để `php artisan migrate` không bị lỗi trùng.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('danh_muc')) {
            Schema::create('danh_muc', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('id_danh_muc_cha')->nullable();
                $table->string('ten');
                $table->string('duong_dan')->unique();
                $table->text('mo_ta')->nullable();
                $table->timestamps();

                $table->foreign('id_danh_muc_cha')
                    ->references('id')
                    ->on('danh_muc')
                    ->nullOnDelete();
            });
        }

        if (!Schema::hasTable('san_pham')) {
            Schema::create('san_pham', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('id_danh_muc')->nullable();
                $table->string('ten');
                $table->text('mo_ta')->nullable();
                $table->text('mo_ta_ngan')->nullable();
                $table->boolean('dang_hoat_dong')->default(true)->index();
                $table->timestamps();

                $table->foreign('id_danh_muc')
                    ->references('id')
                    ->on('danh_muc')
                    ->nullOnDelete();
            });
        }

        if (!Schema::hasTable('bien_the_san_pham')) {
            Schema::create('bien_the_san_pham', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('id_san_pham');
                $table->string('ma_sku')->unique();
                $table->string('ten_bien_the');
                $table->string('don_vi_tinh')->nullable();
                $table->unsignedInteger('so_luong_dong_goi')->default(1);
                $table->decimal('gia_ban_le', 12, 2);
                $table->decimal('gia_khuyen_mai', 12, 2)->nullable();
                $table->unsignedInteger('so_luong_ton')->default(0);
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestamps();

                $table->foreign('id_san_pham')
                    ->references('id')
                    ->on('san_pham')
                    ->cascadeOnDelete();
                $table->index('id_san_pham');
            });
        }

        if (!Schema::hasTable('hinh_anh_san_pham')) {
            Schema::create('hinh_anh_san_pham', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('id_san_pham');
                $table->string('url_hinh_anh');
                $table->string('van_ban_thay_the')->nullable();
                $table->boolean('la_anh_chinh')->default(false);
                $table->unsignedInteger('thu_tu')->default(0);
                $table->timestamps();

                $table->foreign('id_san_pham')
                    ->references('id')
                    ->on('san_pham')
                    ->cascadeOnDelete();
                $table->index(['id_san_pham', 'la_anh_chinh']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('hinh_anh_san_pham');
        Schema::dropIfExists('bien_the_san_pham');
        Schema::dropIfExists('san_pham');
        Schema::dropIfExists('danh_muc');
    }
};
