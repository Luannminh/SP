<?php

namespace Tests\Concerns;

use Illuminate\Support\Facades\DB;

trait CreatesOrderTables
{
    private function createOrderTables(): void
    {
        config(['database.default' => 'store_order_test', 'database.connections.store_order_test' => [
            'driver' => 'sqlite', 'database' => ':memory:',
        ]]);
        DB::unprepared(<<<'SQL'
            CREATE TABLE khuyen_mai (id INTEGER PRIMARY KEY, ma TEXT UNIQUE, ten TEXT, mo_ta TEXT,
                loai_giam_gia TEXT, gia_tri_giam NUMERIC, gia_tri_don_toi_thieu INTEGER DEFAULT 0,
                muc_giam_toi_da INTEGER, gioi_han_su_dung INTEGER, so_lan_da_dung INTEGER DEFAULT 0,
                ngay_bat_dau TEXT, ngay_ket_thuc TEXT, dang_hoat_dong INTEGER DEFAULT 1, ngay_cap_nhat TEXT);
            CREATE TABLE don_hang (id INTEGER PRIMARY KEY, ma_don_hang TEXT UNIQUE, id_khach_hang, ten_khach_hang,
                tinh_thanh, phuong_xa, ghn_province_id INTEGER, ghn_ward_id INTEGER,
                sdt_khach_hang, email_khach_hang, dia_chi_giao_hang, tien_hang, id_khuyen_mai INTEGER, ma_khuyen_mai,
                tien_giam_gia, phi_van_chuyen, phuong_thuc_thanh_toan, ngay_tao, ngay_cap_nhat, ngay_huy, ly_do_huy,
                trang_thai DEFAULT 'PENDING', trang_thai_thanh_toan DEFAULT 'UNPAID',
                tong_tien AS (tien_hang + phi_van_chuyen - tien_giam_gia));
            CREATE TABLE bien_the_san_pham (id INTEGER PRIMARY KEY, so_luong_ton, ngay_cap_nhat);
            CREATE TABLE lo_hang (id INTEGER PRIMARY KEY, id_bien_the INTEGER, so_luong_con_lai INTEGER, han_su_dung, ngay_cap_nhat);
            INSERT INTO bien_the_san_pham VALUES (1, 2, NULL);
            INSERT INTO lo_hang VALUES (1, 1, 2, '2030-01-01', NULL);
            CREATE TABLE giao_dich_kho (id_bien_the, id_lo_hang, id_don_hang, id_quan_tri_vien, loai_giao_dich,
                so_luong_thay_doi INTEGER, ton_truoc, ton_sau, ghi_chu);
            CREATE TABLE chi_tiet_don_hang (id INTEGER PRIMARY KEY, id_don_hang, id_bien_the, ten_san_pham,
                ten_bien_the, ma_sku, don_vi_tinh, so_luong, don_gia, so_luong_quy_doi, thanh_tien AS (so_luong * don_gia));
            CREATE TABLE lich_su_trang_thai_don_hang (id INTEGER PRIMARY KEY, id_don_hang, id_quan_tri_vien, trang_thai, ghi_chu, ngay_tao);
            CREATE TABLE quan_tri_vien (id, ho_ten);
            CREATE TABLE hoa_don (id, id_don_hang);
        SQL);
        (require database_path('migrations/2026_12_17_150000_add_shipping_vouchers.php'))->up();
    }
}
