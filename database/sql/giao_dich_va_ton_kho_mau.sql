-- Chạy thủ công trên cơ sở dữ liệu PostgreSQL của webshop.
-- Mỗi biến thể đang bán và có tồn kho bằng 0 nhận một lô nhập và một đơn bán mẫu.
-- Số lượng nhập, xuất và tồn tính theo đơn vị bán của SKU.
-- Chạy lại sẽ bỏ qua các biến thể đã được tạo đơn mẫu.

BEGIN;

SET LOCAL search_path = pg_catalog, public;

DO $$
DECLARE
    v_bien_the record;
    v_id_lo bigint;
    v_id_don bigint;
    v_ma_don text;
    v_so_luong_ban integer;
    v_so_luong_nhap integer;
    v_ton_muc_tieu integer;
    v_thoi_diem_giao timestamptz := CURRENT_TIMESTAMP;
    v_thoi_diem_dat timestamptz := v_thoi_diem_giao - INTERVAL '2 minutes';
    v_thoi_diem_nhap timestamptz := v_thoi_diem_dat - INTERVAL '1 minute';
BEGIN
    FOR v_bien_the IN
        SELECT b.id, b.ma_sku, b.ten_bien_the, b.don_vi_tinh, b.so_luong_dong_goi,
               COALESCE(b.gia_khuyen_mai, b.gia_ban_le) AS don_gia,
               p.ten AS ten_san_pham
        FROM bien_the_san_pham AS b
        JOIN san_pham AS p ON p.id = b.id_san_pham
        WHERE p.dang_hoat_dong
          AND b.dang_hoat_dong
          AND b.so_luong_ton = 0
        ORDER BY b.id
        FOR UPDATE OF b
    LOOP
        v_ma_don := 'DEMO-KHO-' || v_bien_the.id;

        IF EXISTS (SELECT 1 FROM don_hang WHERE ma_don_hang = v_ma_don)
           OR EXISTS (
               SELECT 1
               FROM lo_hang
               WHERE id_bien_the = v_bien_the.id
                 AND so_luong_con_lai <> 0
           ) THEN
            CONTINUE;
        END IF;

        -- Đổi các công thức này nếu cần số lượng bán hoặc tồn cuối khác.
        v_ton_muc_tieu := 24 + (v_bien_the.id % 49);
        v_so_luong_ban := 1 + (v_bien_the.id % 4);
        v_so_luong_nhap := v_ton_muc_tieu + v_so_luong_ban;

        INSERT INTO lo_hang (
            id_bien_the, ma_lo, han_su_dung, so_luong_ban_dau, so_luong_con_lai,
            ngay_nhap, ngay_tao, ngay_cap_nhat
        )
        VALUES (
            v_bien_the.id, v_ma_don, CURRENT_DATE + 90, v_so_luong_nhap, v_ton_muc_tieu,
            v_thoi_diem_nhap, v_thoi_diem_nhap, v_thoi_diem_giao
        )
        RETURNING id INTO v_id_lo;

        INSERT INTO don_hang (
            ma_don_hang, ten_khach_hang, sdt_khach_hang, dia_chi_giao_hang,
            tien_hang, phuong_thuc_thanh_toan, trang_thai_thanh_toan, trang_thai,
            ngay_xac_nhan, ngay_giao, ngay_tao, ngay_cap_nhat
        )
        VALUES (
            v_ma_don, 'Khách hàng mẫu', '0000000000', 'Địa chỉ giả lập',
            v_so_luong_ban * v_bien_the.don_gia, 'COD', 'PAID', 'DELIVERED',
            v_thoi_diem_dat, v_thoi_diem_giao, v_thoi_diem_dat, v_thoi_diem_giao
        )
        RETURNING id INTO v_id_don;

        INSERT INTO chi_tiet_don_hang (
            id_don_hang, id_bien_the, ten_san_pham, ten_bien_the, ma_sku, don_vi_tinh,
            so_luong, so_luong_quy_doi, don_gia, ngay_tao
        )
        VALUES (
            v_id_don, v_bien_the.id, v_bien_the.ten_san_pham, v_bien_the.ten_bien_the,
            v_bien_the.ma_sku, v_bien_the.don_vi_tinh, v_so_luong_ban,
            v_so_luong_ban * v_bien_the.so_luong_dong_goi, v_bien_the.don_gia, v_thoi_diem_dat
        );

        INSERT INTO lich_su_trang_thai_don_hang (id_don_hang, trang_thai, ngay_tao)
        VALUES
            (v_id_don, 'CONFIRMED', v_thoi_diem_dat),
            (v_id_don, 'DELIVERED', v_thoi_diem_giao);

        INSERT INTO giao_dich_kho (
            id_bien_the, id_lo_hang, id_don_hang, loai_giao_dich,
            so_luong_thay_doi, ton_truoc, ton_sau, ghi_chu, ngay_tao
        )
        VALUES
            (v_bien_the.id, v_id_lo, NULL, 'IMPORT',
             v_so_luong_nhap, 0, v_so_luong_nhap, 'Nhập kho mẫu', v_thoi_diem_nhap),
            (v_bien_the.id, v_id_lo, v_id_don, 'EXPORT',
             -v_so_luong_ban, v_so_luong_nhap, v_ton_muc_tieu, 'Xuất kho cho đơn mẫu', v_thoi_diem_giao);

        UPDATE bien_the_san_pham
        SET so_luong_ton = v_ton_muc_tieu,
            ngay_cap_nhat = v_thoi_diem_giao
        WHERE id = v_bien_the.id;
    END LOOP;
END;
$$;

-- Đối chiếu số lượng nhập, bán và tồn hiện tại sau khi chạy.
SELECT b.ma_sku, c.ten_san_pham, c.ten_bien_the, c.don_vi_tinh, d.ma_don_hang,
       l.so_luong_ban_dau AS so_luong_nhap, c.so_luong AS so_luong_ban,
       l.so_luong_con_lai AS ton_theo_lo, b.so_luong_ton AS ton_hien_tai
FROM don_hang AS d
JOIN chi_tiet_don_hang AS c ON c.id_don_hang = d.id
JOIN bien_the_san_pham AS b ON b.id = c.id_bien_the
JOIN giao_dich_kho AS g ON g.id_don_hang = d.id AND g.id_bien_the = b.id
JOIN lo_hang AS l ON l.id = g.id_lo_hang
WHERE d.ma_don_hang = 'DEMO-KHO-' || b.id
  AND g.loai_giao_dich = 'EXPORT'
ORDER BY b.id;

COMMIT;
