<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $driver = DB::getDriverName();

        // 1. Tạo các kiểu ENUM nếu là PostgreSQL
        if ($driver === 'pgsql') {
            DB::statement("DO $$ BEGIN
                CREATE TYPE kieu_giao_dich_kho AS ENUM ('IMPORT', 'EXPORT', 'ADJUSTMENT', 'RETURN');
                CREATE TYPE kieu_trang_thai_don_hang AS ENUM ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'DELIVERED', 'CANCELLED');
                CREATE TYPE kieu_trang_thai_hoa_don AS ENUM ('DRAFT', 'ISSUED', 'CANCELLED');
                CREATE TYPE kieu_vai_tro AS ENUM ('ADMIN', 'STAFF');
                CREATE TYPE loai_giam_gia AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT');
                CREATE TYPE phuong_thuc_thanh_toan AS ENUM ('COD', 'BANK_TRANSFER', 'ONLINE', 'PAYOS');
                CREATE TYPE trang_thai_thanh_toan AS ENUM ('UNPAID', 'PAID', 'FAILED', 'REFUNDED');
            EXCEPTION WHEN duplicate_object THEN null;
            END $$;");
        }

        // 2. Danh mục
        if (!Schema::hasTable('danh_muc')) {
            Schema::create('danh_muc', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_danh_muc_cha')->nullable()->constrained('danh_muc')->nullOnDelete();
                $table->string('ten');
                $table->string('duong_dan')->unique();
                $table->text('mo_ta')->nullable();
                $table->text('url_hinh_anh')->nullable();
                $table->integer('thu_tu')->default(0);
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
            });
        }

        // 3. Sản phẩm
        if (!Schema::hasTable('san_pham')) {
            Schema::create('san_pham', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_danh_muc')->constrained('danh_muc');
                $table->string('ten');
                $table->string('duong_dan')->unique();
                $table->text('mo_ta_ngan')->nullable();
                $table->text('mo_ta')->nullable();
                $table->string('thuong_hieu')->nullable();
                $table->boolean('noi_bat')->default(false);
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->text('thanh_phan')->nullable();
                $table->text('huong_dan_su_dung')->nullable();
                $table->index('id_danh_muc');
            });
        }

        // 4. Biến thể sản phẩm
        if (!Schema::hasTable('bien_the_san_pham')) {
            Schema::create('bien_the_san_pham', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_san_pham')->constrained('san_pham');
                $table->string('ma_sku')->unique();
                $table->string('ten_bien_the');
                $table->string('don_vi_tinh');
                $table->string('huong_vi')->nullable();
                $table->decimal('khoi_luong_gram', 10, 2)->nullable();
                $table->decimal('the_tich_ml', 10, 2)->nullable();
                $table->integer('so_luong_dong_goi')->default(1);
                $table->decimal('gia_ban_le', 14, 2);
                $table->decimal('gia_khuyen_mai', 14, 2)->nullable();
                $table->integer('so_luong_ton')->default(0);
                $table->integer('nguong_ton_thap')->default(5);
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->string('quy_cach_dong_goi')->nullable();
                $table->decimal('gia_thung', 14, 2)->nullable();
                $table->decimal('gia_ban_le_chua_vat', 14, 2)->nullable();
                $table->string('ma_vach', 13)->nullable();
                $table->decimal('chieu_dai_thung_cm', 7, 1)->nullable();
                $table->decimal('chieu_rong_thung_cm', 7, 1)->nullable();
                $table->decimal('chieu_cao_thung_cm', 7, 1)->nullable();
                $table->boolean('khoi_luong_uoc_tinh')->default(false);
                $table->index('id_san_pham');
            });
        }

        // 5. Hình ảnh sản phẩm
        if (!Schema::hasTable('hinh_anh_san_pham')) {
            Schema::create('hinh_anh_san_pham', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_san_pham')->constrained('san_pham');
                $table->text('url_hinh_anh');
                $table->string('van_ban_thay_the')->nullable();
                $table->boolean('la_anh_chinh')->default(false);
                $table->integer('thu_tu')->default(0);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->index('id_san_pham');
            });
        }

        // 6. Khuyến mãi
        if (!Schema::hasTable('khuyen_mai')) {
            Schema::create('khuyen_mai', function (Blueprint $table) {
                $table->id();
                $table->string('ma')->unique();
                $table->string('ten');
                $table->text('mo_ta')->nullable();
                $table->string('loai_giam_gia', 20)->default('FIXED_AMOUNT');
                $table->decimal('gia_tri_giam', 14, 2);
                $table->decimal('gia_tri_don_toi_thieu', 14, 2)->default(0);
                $table->decimal('muc_giam_toi_da', 14, 2)->nullable();
                $table->integer('gioi_han_su_dung')->nullable();
                $table->integer('so_lan_da_dung')->default(0);
                $table->timestampTz('ngay_bat_dau');
                $table->timestampTz('ngay_ket_thuc');
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
            });
        }

        // 7. Lô hàng
        if (!Schema::hasTable('lo_hang')) {
            Schema::create('lo_hang', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_bien_the')->constrained('bien_the_san_pham');
                $table->string('ma_lo');
                $table->date('ngay_san_xuat')->nullable();
                $table->date('han_su_dung');
                $table->integer('so_luong_ban_dau');
                $table->integer('so_luong_con_lai');
                $table->decimal('gia_von', 14, 2)->nullable();
                $table->timestampTz('ngay_nhap')->useCurrent();
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->index('id_bien_the');
            });
        }

        // 8. Quản trị viên
        if (!Schema::hasTable('quan_tri_vien')) {
            Schema::create('quan_tri_vien', function (Blueprint $table) {
                $table->id();
                $table->string('ten_dang_nhap')->unique();
                $table->string('mat_khau_bam');
                $table->string('ho_ten');
                $table->string('email')->nullable()->unique();
                $table->string('vai_tro', 20)->default('ADMIN');
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
            });
        }

        // 9. Khách hàng
        if (!Schema::hasTable('khach_hang')) {
            Schema::create('khach_hang', function (Blueprint $table) {
                $table->id();
                $table->string('ho_ten');
                $table->string('email')->nullable()->unique();
                $table->string('so_dien_thoai')->nullable()->unique();
                $table->string('mat_khau_bam')->nullable();
                $table->integer('diem_tich_luy')->default(0);
                $table->boolean('dang_hoat_dong')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
            });
        }

        // 10. Sổ địa chỉ khách hàng
        if (!Schema::hasTable('dia_chi_khach_hang')) {
            Schema::create('dia_chi_khach_hang', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_khach_hang')->constrained('khach_hang');
                $table->string('ten_nguoi_nhan');
                $table->string('so_dien_thoai');
                $table->text('dia_chi');
                $table->boolean('la_mac_dinh')->default(false);
                $table->integer('ghn_province_id')->nullable();
                $table->integer('ghn_ward_id')->nullable();
                $table->string('tinh_thanh')->nullable();
                $table->string('phuong_xa')->nullable();
                $table->index('id_khach_hang');
            });
        }

        // 11. Giỏ hàng & chi tiết giỏ hàng
        if (!Schema::hasTable('gio_hang')) {
            Schema::create('gio_hang', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_khach_hang')->unique()->constrained('khach_hang');
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
            });
        }

        if (!Schema::hasTable('chi_tiet_gio_hang')) {
            Schema::create('chi_tiet_gio_hang', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_gio_hang')->constrained('gio_hang')->cascadeOnDelete();
                $table->foreignId('id_bien_the')->constrained('bien_the_san_pham');
                $table->integer('so_luong')->default(1);
                $table->string('don_vi_tinh');
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->unique(['id_gio_hang', 'id_bien_the', 'don_vi_tinh']);
                $table->index('id_bien_the');
            });
        }

        // 12. Đơn hàng
        if (!Schema::hasTable('don_hang')) {
            Schema::create('don_hang', function (Blueprint $table) {
                $table->id();
                $table->string('ma_don_hang')->unique();
                $table->foreignId('id_khach_hang')->nullable()->constrained('khach_hang');
                $table->foreignId('id_khuyen_mai')->nullable()->constrained('khuyen_mai');
                $table->string('ma_khuyen_mai')->nullable();
                $table->string('ten_khach_hang');
                $table->string('sdt_khach_hang');
                $table->string('email_khach_hang')->nullable();
                $table->text('dia_chi_giao_hang');
                $table->string('tinh_thanh')->nullable();
                $table->string('phuong_xa')->nullable();
                $table->text('ghi_chu_khach_hang')->nullable();
                $table->decimal('tien_hang', 14, 2)->default(0);
                $table->decimal('phi_van_chuyen', 14, 2)->default(0);
                $table->decimal('tien_giam_gia', 14, 2)->default(0);
                $table->string('phuong_thuc_thanh_toan', 24)->default('COD');
                $table->string('trang_thai_thanh_toan', 20)->default('UNPAID');
                $table->string('trang_thai', 20)->default('PENDING');
                $table->timestampTz('ngay_xac_nhan')->nullable();
                $table->timestampTz('ngay_giao')->nullable();
                $table->timestampTz('ngay_huy')->nullable();
                $table->text('ly_do_huy')->nullable();
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->integer('ghn_province_id')->nullable();
                $table->integer('ghn_ward_id')->nullable();
                $table->integer('ghn_service_type_id')->nullable();
                $table->string('ghn_order_code', 50)->nullable();
                $table->integer('ghn_weight_gram')->nullable();
                $table->bigInteger('ghn_insurance_value')->nullable();
                $table->bigInteger('ghn_cod_value')->nullable();
                $table->bigInteger('ghn_total_fee')->nullable();
                $table->index('id_khach_hang');
                $table->index('id_khuyen_mai');
            });

            if ($driver === 'pgsql' || $driver === 'sqlite' || $driver === 'mysql') {
                DB::statement('ALTER TABLE don_hang ADD COLUMN tong_tien NUMERIC GENERATED ALWAYS AS (tien_hang + phi_van_chuyen - tien_giam_gia) STORED');
            }
        }

        // 13. Chi tiết đơn hàng
        if (!Schema::hasTable('chi_tiet_don_hang')) {
            Schema::create('chi_tiet_don_hang', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_don_hang')->constrained('don_hang');
                $table->foreignId('id_bien_the')->constrained('bien_the_san_pham');
                $table->string('ten_san_pham');
                $table->string('ten_bien_the');
                $table->string('ma_sku');
                $table->string('don_vi_tinh');
                $table->integer('so_luong');
                $table->decimal('don_gia', 14, 2);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->integer('so_luong_quy_doi')->default(1);
                $table->index('id_don_hang');
                $table->index('id_bien_the');
            });

            if ($driver === 'pgsql' || $driver === 'sqlite' || $driver === 'mysql') {
                DB::statement('ALTER TABLE chi_tiet_don_hang ADD COLUMN thanh_tien NUMERIC GENERATED ALWAYS AS (so_luong * don_gia) STORED');
            }
        }

        // 14. Lịch sử trạng thái đơn hàng
        if (!Schema::hasTable('lich_su_trang_thai_don_hang')) {
            Schema::create('lich_su_trang_thai_don_hang', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_don_hang')->constrained('don_hang');
                $table->foreignId('id_quan_tri_vien')->nullable()->constrained('quan_tri_vien');
                $table->string('trang_thai', 20);
                $table->text('ghi_chu')->nullable();
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->index('id_don_hang');
                $table->index('id_quan_tri_vien');
            });
        }

        // 15. Hóa đơn
        if (!Schema::hasTable('hoa_don')) {
            Schema::create('hoa_don', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_don_hang')->unique()->constrained('don_hang');
                $table->foreignId('id_quan_tri_vien')->nullable()->constrained('quan_tri_vien');
                $table->string('so_hoa_don')->nullable()->unique();
                $table->string('trang_thai', 20)->default('DRAFT');
                $table->timestampTz('ngay_phat_hanh')->nullable();
                $table->string('ten_nguoi_mua');
                $table->string('ma_so_thue_nguoi_mua')->nullable();
                $table->text('dia_chi_nguoi_mua')->nullable();
                $table->string('email_nguoi_mua')->nullable();
                $table->string('ten_nguoi_ban');
                $table->string('ma_so_thue_nguoi_ban')->nullable();
                $table->text('dia_chi_nguoi_ban');
                $table->decimal('tien_hang_chua_thue', 14, 2);
                $table->decimal('tien_giam_gia', 14, 2)->default(0);
                $table->decimal('phi_van_chuyen_chua_thue', 14, 2)->default(0);
                $table->decimal('tien_thue_van_chuyen', 14, 2)->default(0);
                $table->decimal('tong_tien_thue', 14, 2);
                $table->string('don_vi_tien_te', 3)->default('VND');
                $table->timestampTz('ngay_huy')->nullable();
                $table->text('ly_do_huy')->nullable();
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->index('id_quan_tri_vien');
            });

            if ($driver === 'pgsql' || $driver === 'sqlite' || $driver === 'mysql') {
                DB::statement('ALTER TABLE hoa_don ADD COLUMN tong_thanh_toan NUMERIC GENERATED ALWAYS AS (tien_hang_chua_thue - tien_giam_gia + phi_van_chuyen_chua_thue + tong_tien_thue) STORED');
            }
        }

        // 16. Chi tiết hóa đơn
        if (!Schema::hasTable('chi_tiet_hoa_don')) {
            Schema::create('chi_tiet_hoa_don', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_hoa_don')->constrained('hoa_don');
                $table->foreignId('id_chi_tiet_don_hang')->unique()->constrained('chi_tiet_don_hang');
                $table->string('ten_san_pham');
                $table->string('ten_bien_the');
                $table->string('don_vi_tinh');
                $table->integer('so_luong');
                $table->decimal('don_gia_chua_thue', 14, 2);
                $table->decimal('tien_giam_gia', 14, 2)->default(0);
                $table->decimal('thue_suat', 5, 2);
                $table->index('id_hoa_don');
            });

            if ($driver === 'pgsql' || $driver === 'sqlite' || $driver === 'mysql') {
                DB::statement('ALTER TABLE chi_tiet_hoa_don ADD COLUMN tien_truoc_thue NUMERIC GENERATED ALWAYS AS (so_luong * don_gia_chua_thue - tien_giam_gia) STORED');
                DB::statement('ALTER TABLE chi_tiet_hoa_don ADD COLUMN tien_thue NUMERIC GENERATED ALWAYS AS (ROUND((so_luong * don_gia_chua_thue - tien_giam_gia) * thue_suat / 100, 0)) STORED');
                DB::statement('ALTER TABLE chi_tiet_hoa_don ADD COLUMN thanh_tien NUMERIC GENERATED ALWAYS AS ((so_luong * don_gia_chua_thue - tien_giam_gia) + ROUND((so_luong * don_gia_chua_thue - tien_giam_gia) * thue_suat / 100, 0)) STORED');
            }
        }

        // 17. Giao dịch kho
        if (!Schema::hasTable('giao_dich_kho')) {
            Schema::create('giao_dich_kho', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_bien_the')->constrained('bien_the_san_pham');
                $table->foreignId('id_lo_hang')->nullable()->constrained('lo_hang');
                $table->foreignId('id_quan_tri_vien')->nullable()->constrained('quan_tri_vien');
                $table->foreignId('id_don_hang')->nullable()->constrained('don_hang');
                $table->string('loai_giao_dich', 20);
                $table->integer('so_luong_thay_doi');
                $table->integer('ton_truoc');
                $table->integer('ton_sau');
                $table->text('ghi_chu')->nullable();
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->index('id_bien_the');
                $table->index('id_lo_hang');
                $table->index('id_quan_tri_vien');
                $table->index('id_don_hang');
            });
        }

        // 18. Đánh giá sản phẩm
        if (!Schema::hasTable('danh_gia')) {
            Schema::create('danh_gia', function (Blueprint $table) {
                $table->id();
                $table->foreignId('id_khach_hang')->constrained('khach_hang');
                $table->foreignId('id_san_pham')->constrained('san_pham');
                $table->unsignedTinyInteger('so_sao');
                $table->text('noi_dung')->nullable();
                $table->boolean('trang_thai')->default(true);
                $table->timestampTz('ngay_tao')->useCurrent();
                $table->timestampTz('ngay_cap_nhat')->useCurrent();
                $table->unique(['id_khach_hang', 'id_san_pham']);
                $table->index('id_san_pham');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('danh_gia');
        Schema::dropIfExists('giao_dich_kho');
        Schema::dropIfExists('chi_tiet_hoa_don');
        Schema::dropIfExists('hoa_don');
        Schema::dropIfExists('lich_su_trang_thai_don_hang');
        Schema::dropIfExists('chi_tiet_don_hang');
        Schema::dropIfExists('don_hang');
        Schema::dropIfExists('chi_tiet_gio_hang');
        Schema::dropIfExists('gio_hang');
        Schema::dropIfExists('dia_chi_khach_hang');
        Schema::dropIfExists('khach_hang');
        Schema::dropIfExists('quan_tri_vien');
        Schema::dropIfExists('lo_hang');
        Schema::dropIfExists('khuyen_mai');
        Schema::dropIfExists('hinh_anh_san_pham');
        Schema::dropIfExists('bien_the_san_pham');
        Schema::dropIfExists('san_pham');
        Schema::dropIfExists('danh_muc');
    }
};
