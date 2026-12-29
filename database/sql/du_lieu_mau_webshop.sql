-- Chạy thủ công trên PostgreSQL. Có thể chạy lại mà không nhân đôi các bản ghi mẫu.
-- Dùng sản phẩm và biến thể hiện có để tạo đơn hàng, hóa đơn và giao dịch kho.
-- Không ghi vào san_pham, bien_the_san_pham hoặc hinh_anh_san_pham.

BEGIN;

SET LOCAL search_path = pg_catalog, public;
SELECT pg_advisory_xact_lock(hashtextextended('dt-webshop:du-lieu-mau', 0));

INSERT INTO danh_muc (ten, duong_dan, mo_ta)
VALUES ('Danh mục mẫu', 'demo-fixture-danh-muc', 'Danh mục dùng để kiểm thử')
ON CONFLICT (duong_dan) DO NOTHING;

INSERT INTO danh_muc (id_danh_muc_cha, ten, duong_dan)
SELECT id, 'Danh mục con mẫu', 'demo-fixture-danh-muc-con'
FROM danh_muc
WHERE duong_dan = 'demo-fixture-danh-muc'
ON CONFLICT (duong_dan) DO NOTHING;

-- Hash được tạo từ mật khẩu ngẫu nhiên dùng riêng cho dữ liệu mẫu.
INSERT INTO quan_tri_vien (ten_dang_nhap, mat_khau_bam, ho_ten, email, vai_tro, dang_hoat_dong)
VALUES (
    'demo_fixture_staff', '$2y$10$GrRBRdMkh.uAv6t0.JHvmeXAyDVrgzl.5uRbhgG22pMBD7X5BCJ3e',
    'Tài khoản quản trị mẫu', 'staff.demo@example.com', 'ADMIN', false
)
ON CONFLICT (ten_dang_nhap) DO NOTHING;

INSERT INTO khach_hang (ho_ten, email, so_dien_thoai, diem_tich_luy)
VALUES ('Khách hàng mẫu', 'customer.demo@example.com', '0000000042', 120)
ON CONFLICT (email) DO NOTHING;

INSERT INTO dia_chi_khach_hang (id_khach_hang, ten_nguoi_nhan, so_dien_thoai, dia_chi, la_mac_dinh)
SELECT k.id, k.ho_ten, k.so_dien_thoai, '42 Đường Mẫu, TP. Hồ Chí Minh', true
FROM khach_hang AS k
WHERE k.email = 'customer.demo@example.com'
  AND NOT EXISTS (
      SELECT 1
      FROM dia_chi_khach_hang AS a
      WHERE a.id_khach_hang = k.id AND a.dia_chi = '42 Đường Mẫu, TP. Hồ Chí Minh'
  );

INSERT INTO khuyen_mai (
    ma, ten, mo_ta, loai_giam_gia, gia_tri_giam, gia_tri_don_toi_thieu,
    gioi_han_su_dung, ngay_bat_dau, ngay_ket_thuc
)
VALUES (
    'DEMO-FIXTURE-1100', 'Ưu đãi mẫu', 'Giảm 1.100 VND trên giá đã gồm thuế',
    'FIXED_AMOUNT', 1100, 2000, 20, CURRENT_TIMESTAMP - INTERVAL '1 day',
    CURRENT_TIMESTAMP + INTERVAL '30 days'
)
ON CONFLICT (ma) DO NOTHING;

DO $$
DECLARE
    v_ma_don constant text := 'DEMO-FIXTURE-001';
    v_thue_suat constant numeric := 10;
    v_now constant timestamptz := CURRENT_TIMESTAMP;
    v_dat_hang constant timestamptz := v_now - INTERVAL '2 minutes';
    v_nhap_kho constant timestamptz := v_now - INTERVAL '3 minutes';
    v_bien_the record;
    v_khach_hang khach_hang%ROWTYPE;
    v_id_nhan_vien bigint;
    v_id_khuyen_mai bigint;
    v_id_don bigint;
    v_id_chi_tiet bigint;
    v_id_hoa_don bigint;
    v_id_lo bigint;
    v_gia_chua_thue numeric;
    v_gia_da_thue numeric;
    v_giam_gia numeric;
    v_giam_gia_chua_thue numeric;
    v_tien_thue numeric;
BEGIN
    IF EXISTS (SELECT 1 FROM don_hang WHERE ma_don_hang = v_ma_don) THEN
        RETURN;
    END IF;

    SELECT b.id, b.ma_sku, b.ten_bien_the, b.don_vi_tinh, b.so_luong_dong_goi,
           b.gia_ban_le, b.so_luong_ton, p.ten AS ten_san_pham
    INTO v_bien_the
    FROM bien_the_san_pham AS b
    JOIN san_pham AS p ON p.id = b.id_san_pham
    WHERE p.dang_hoat_dong AND b.dang_hoat_dong AND b.gia_ban_le >= 2000
    ORDER BY b.id
    LIMIT 1
    FOR UPDATE OF b;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cần một biến thể đang bán có giá từ 2.000 VND để tạo đơn mẫu.';
    END IF;

    SELECT * INTO STRICT v_khach_hang FROM khach_hang WHERE email = 'customer.demo@example.com';
    SELECT id INTO STRICT v_id_nhan_vien FROM quan_tri_vien WHERE ten_dang_nhap = 'demo_fixture_staff';
    SELECT id, gia_tri_giam INTO STRICT v_id_khuyen_mai, v_giam_gia
    FROM khuyen_mai WHERE ma = 'DEMO-FIXTURE-1100';

    -- Thuế suất 10% là thông số của đơn giả lập.
    v_gia_chua_thue := round(v_bien_the.gia_ban_le / (1 + v_thue_suat / 100));
    v_gia_da_thue := v_gia_chua_thue + round(v_gia_chua_thue * v_thue_suat / 100);
    v_giam_gia_chua_thue := round(v_giam_gia / (1 + v_thue_suat / 100));
    v_tien_thue := round((v_gia_chua_thue - v_giam_gia_chua_thue) * v_thue_suat / 100);

    INSERT INTO don_hang (
        ma_don_hang, id_khach_hang, id_khuyen_mai, ma_khuyen_mai, ten_khach_hang,
        sdt_khach_hang, email_khach_hang, dia_chi_giao_hang, tinh_thanh, tien_hang,
        tien_giam_gia, phuong_thuc_thanh_toan, trang_thai_thanh_toan, trang_thai,
        ngay_xac_nhan, ngay_giao, ngay_tao, ngay_cap_nhat
    )
    VALUES (
        v_ma_don, v_khach_hang.id, v_id_khuyen_mai, 'DEMO-FIXTURE-1100', v_khach_hang.ho_ten,
        v_khach_hang.so_dien_thoai, v_khach_hang.email, '42 Đường Mẫu, TP. Hồ Chí Minh',
        'TP. Hồ Chí Minh', v_gia_da_thue, v_giam_gia, 'COD', 'PAID', 'DELIVERED',
        v_dat_hang, v_now, v_dat_hang, v_now
    )
    RETURNING id INTO v_id_don;

    UPDATE khuyen_mai
    SET so_lan_da_dung = so_lan_da_dung + 1, ngay_cap_nhat = v_now
    WHERE id = v_id_khuyen_mai;

    INSERT INTO chi_tiet_don_hang (
        id_don_hang, id_bien_the, ten_san_pham, ten_bien_the, ma_sku, don_vi_tinh,
        so_luong, so_luong_quy_doi, don_gia, ngay_tao
    )
    VALUES (
        v_id_don, v_bien_the.id, v_bien_the.ten_san_pham, v_bien_the.ten_bien_the,
        v_bien_the.ma_sku, v_bien_the.don_vi_tinh, 1, v_bien_the.so_luong_dong_goi,
        v_gia_da_thue, v_dat_hang
    )
    RETURNING id INTO v_id_chi_tiet;

    INSERT INTO lich_su_trang_thai_don_hang (id_don_hang, id_quan_tri_vien, trang_thai, ngay_tao)
    VALUES (v_id_don, v_id_nhan_vien, 'CONFIRMED', v_dat_hang),
           (v_id_don, v_id_nhan_vien, 'DELIVERED', v_now);

    -- Nhập và xuất hết một lô mẫu để tồn kho của SKU giữ nguyên.
    INSERT INTO lo_hang (
        id_bien_the, ma_lo, han_su_dung, so_luong_ban_dau, so_luong_con_lai,
        ngay_nhap, ngay_tao, ngay_cap_nhat
    )
    VALUES (v_bien_the.id, v_ma_don, CURRENT_DATE + 90, 1, 0, v_nhap_kho, v_nhap_kho, v_now)
    RETURNING id INTO v_id_lo;

    INSERT INTO giao_dich_kho (
        id_bien_the, id_lo_hang, id_quan_tri_vien, id_don_hang, loai_giao_dich,
        so_luong_thay_doi, ton_truoc, ton_sau, ghi_chu, ngay_tao
    )
    VALUES
        (v_bien_the.id, v_id_lo, v_id_nhan_vien, NULL, 'IMPORT', 1,
         v_bien_the.so_luong_ton, v_bien_the.so_luong_ton + 1, 'Nhập lô mẫu', v_nhap_kho),
        (v_bien_the.id, v_id_lo, v_id_nhan_vien, v_id_don, 'EXPORT', -1,
         v_bien_the.so_luong_ton + 1, v_bien_the.so_luong_ton, 'Xuất lô mẫu', v_now);

    INSERT INTO hoa_don (
        id_don_hang, id_quan_tri_vien, so_hoa_don, trang_thai, ngay_phat_hanh,
        ten_nguoi_mua, email_nguoi_mua, dia_chi_nguoi_mua, ten_nguoi_ban, dia_chi_nguoi_ban,
        tien_hang_chua_thue, tien_giam_gia, tong_tien_thue
    )
    VALUES (
        v_id_don, v_id_nhan_vien, 'HD-DEMO-FIXTURE-001', 'ISSUED', v_now,
        v_khach_hang.ho_ten, v_khach_hang.email, '42 Đường Mẫu, TP. Hồ Chí Minh',
        'Cửa hàng mẫu', '01 Đường Mẫu, TP. Hồ Chí Minh',
        v_gia_chua_thue, v_giam_gia_chua_thue, v_tien_thue
    )
    RETURNING id INTO v_id_hoa_don;

    INSERT INTO chi_tiet_hoa_don (
        id_hoa_don, id_chi_tiet_don_hang, ten_san_pham, ten_bien_the, don_vi_tinh,
        so_luong, don_gia_chua_thue, tien_giam_gia, thue_suat
    )
    VALUES (
        v_id_hoa_don, v_id_chi_tiet, v_bien_the.ten_san_pham, v_bien_the.ten_bien_the,
        v_bien_the.don_vi_tinh, 1, v_gia_chua_thue, v_giam_gia_chua_thue, v_thue_suat
    );
END;
$$;

-- Các bảng Laravel và bảng products dùng cho API CRUD cũ.
INSERT INTO products (name, price, quantity, description, created_at, updated_at)
SELECT '[DEMO-FIXTURE] Sản phẩm CRUD', 45000, 12, 'Dữ liệu mẫu cho bảng products',
       CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = '[DEMO-FIXTURE] Sản phẩm CRUD');

INSERT INTO users (name, email, password, created_at, updated_at)
VALUES (
    'Người dùng mẫu', 'user.demo@example.com',
    '$2y$10$GrRBRdMkh.uAv6t0.JHvmeXAyDVrgzl.5uRbhgG22pMBD7X5BCJ3e',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO sessions (id, user_id, ip_address, user_agent, payload, last_activity)
SELECT 'demo-fixture-expired-session', id, '192.0.2.10', 'Fixture', 'YTowOnt9', 1
FROM users WHERE email = 'user.demo@example.com'
ON CONFLICT (id) DO NOTHING;

INSERT INTO password_reset_tokens (email, token, created_at)
VALUES (
    'user.demo@example.com', '$2y$10$GrRBRdMkh.uAv6t0.JHvmeXAyDVrgzl.5uRbhgG22pMBD7X5BCJ3e',
    TIMESTAMP '2000-01-01 00:00:00'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO personal_access_tokens (
    tokenable_type, tokenable_id, name, token, abilities, expires_at, created_at, updated_at
)
SELECT 'App\Models\User', id, 'demo-fixture-expired-token',
       '5abd60a509d5cc2fd15ac1f5a739374b302ceb5132b82dadaaabae9408a5d479',
       '[]', TIMESTAMP '2000-01-02 00:00:00', TIMESTAMP '2000-01-01 00:00:00',
       TIMESTAMP '2000-01-01 00:00:00'
FROM users WHERE email = 'user.demo@example.com'
ON CONFLICT (token) DO NOTHING;

INSERT INTO cache (key, value, expiration)
VALUES ('demo-fixture-key', 's:4:"demo";', extract(epoch FROM CURRENT_TIMESTAMP + INTERVAL '1 day')::integer)
ON CONFLICT (key) DO NOTHING;

INSERT INTO cache_locks (key, owner, expiration)
VALUES ('demo-fixture-lock', 'demo-fixture-owner', 1)
ON CONFLICT (key) DO NOTHING;

-- Queue riêng chứa payload dùng để kiểm tra dữ liệu, không dành cho worker.
INSERT INTO jobs (queue, payload, attempts, available_at, created_at)
SELECT 'demo-fixture', '{"uuid":"10efc789-45c0-4127-b796-53322aea7e7b","displayName":"Demo fixture"}',
       0, extract(epoch FROM CURRENT_TIMESTAMP + INTERVAL '30 days')::integer,
       extract(epoch FROM CURRENT_TIMESTAMP)::integer
WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE queue = 'demo-fixture');

INSERT INTO job_batches (
    id, name, total_jobs, pending_jobs, failed_jobs, failed_job_ids, options, created_at, finished_at
)
VALUES (
    '08914b9c-e20e-4d9b-8d5b-686ad9f01653', 'demo-fixture-batch', 1, 0, 1,
    '["2600223d-a1fa-4cf2-8841-4c74d231e6dc"]', 'a:0:{}',
    extract(epoch FROM CURRENT_TIMESTAMP)::integer, extract(epoch FROM CURRENT_TIMESTAMP)::integer
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO failed_jobs (uuid, connection, queue, payload, exception)
VALUES (
    '2600223d-a1fa-4cf2-8841-4c74d231e6dc', 'database', 'demo-fixture',
    '{"uuid":"2600223d-a1fa-4cf2-8841-4c74d231e6dc","displayName":"Demo failed fixture"}',
    'RuntimeException: Lỗi job giả lập'
)
ON CONFLICT (uuid) DO NOTHING;

-- Bản ghi mẫu ở batch 0, không trùng tên với file migration trong dự án.
INSERT INTO migrations (migration, batch)
SELECT '0000_00_00_000000_du_lieu_mau', 0
WHERE NOT EXISTS (
    SELECT 1 FROM migrations WHERE migration = '0000_00_00_000000_du_lieu_mau'
);

COMMIT;

SELECT d.ma_don_hang, c.ma_sku, d.trang_thai, d.tong_tien,
       h.so_hoa_don, h.tong_thanh_toan, l.ma_lo, l.so_luong_con_lai
FROM public.don_hang AS d
JOIN public.chi_tiet_don_hang AS c ON c.id_don_hang = d.id
JOIN public.hoa_don AS h ON h.id_don_hang = d.id
JOIN public.giao_dich_kho AS g ON g.id_don_hang = d.id AND g.loai_giao_dich = 'EXPORT'
JOIN public.lo_hang AS l ON l.id = g.id_lo_hang
WHERE d.ma_don_hang = 'DEMO-FIXTURE-001';
