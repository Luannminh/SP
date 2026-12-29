-- Chạy toàn bộ file trên PostgreSQL. Cần ít nhất 10 sản phẩm đang bán có biến thể còn hàng.
-- Chỉ điền các bảng mẫu còn trống và các ô mô tả NULL hoặc chỉ chứa khoảng trắng.
-- Mỗi giỏ dùng một khách hàng mẫu riêng. Đánh giá mẫu được lưu ở trạng thái ẩn.

BEGIN;

SET LOCAL search_path = pg_catalog, public;
LOCK TABLE gio_hang, chi_tiet_gio_hang, danh_gia IN SHARE ROW EXCLUSIVE MODE;

DO $$
DECLARE
    v_tao_gio boolean := NOT EXISTS (SELECT 1 FROM gio_hang);
    v_tao_chi_tiet boolean := NOT EXISTS (SELECT 1 FROM chi_tiet_gio_hang);
    v_tao_danh_gia boolean := NOT EXISTS (SELECT 1 FROM danh_gia);
    v_muc record;
    v_so_muc integer := 0;
    v_email text;
    v_id_khach bigint;
    v_id_gio bigint;
BEGIN
    IF NOT (v_tao_gio OR v_tao_chi_tiet OR v_tao_danh_gia) THEN
        RETURN;
    END IF;

    FOR v_muc IN
        SELECT DISTINCT ON (p.id) p.id AS id_san_pham, b.id AS id_bien_the
        FROM san_pham AS p
        JOIN bien_the_san_pham AS b ON b.id_san_pham = p.id
        WHERE p.dang_hoat_dong AND b.dang_hoat_dong AND b.so_luong_ton > 0
        ORDER BY p.id, b.id
        LIMIT 10
    LOOP
        v_so_muc := v_so_muc + 1;
        v_email := 'gio-hang-mau-' || lpad(v_so_muc::text, 2, '0') || '@example.com';

        IF v_tao_gio THEN
            INSERT INTO khach_hang (ho_ten, email, dang_hoat_dong)
            VALUES ('Khách giỏ mẫu ' || v_so_muc, v_email, false)
            ON CONFLICT (email) DO NOTHING;
        END IF;

        SELECT id INTO v_id_khach
        FROM khach_hang
        WHERE email = v_email AND ho_ten = 'Khách giỏ mẫu ' || v_so_muc;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Không tìm thấy khách hàng mẫu %.', v_email;
        END IF;

        IF v_tao_gio THEN
            INSERT INTO gio_hang (id_khach_hang) VALUES (v_id_khach);
        END IF;

        IF v_tao_chi_tiet THEN
            SELECT id INTO v_id_gio FROM gio_hang WHERE id_khach_hang = v_id_khach;
            IF NOT FOUND THEN
                RAISE EXCEPTION 'Không tìm thấy giỏ hàng mẫu cho %.', v_email;
            END IF;

            INSERT INTO chi_tiet_gio_hang (id_gio_hang, id_bien_the, so_luong, don_vi_tinh)
            VALUES (v_id_gio, v_muc.id_bien_the, 1, 'LE');
        END IF;

        IF v_tao_danh_gia THEN
            INSERT INTO danh_gia (id_khach_hang, id_san_pham, so_sao, noi_dung, trang_thai)
            VALUES (
                v_id_khach, v_muc.id_san_pham, 3 + (v_so_muc % 3),
                '[DỮ LIỆU MẪU] Đánh giá dùng để kiểm thử.', false
            );
        END IF;
    END LOOP;

    IF v_so_muc <> 10 THEN
        RAISE EXCEPTION 'Cần 10 sản phẩm đang bán có biến thể còn hàng, hiện chỉ tìm thấy %.', v_so_muc;
    END IF;
END;
$$;

UPDATE san_pham AS p
SET mo_ta_ngan = CASE WHEN coalesce(p.mo_ta_ngan, '') !~ '[^[:space:]]' THEN m.mo_ta_ngan ELSE p.mo_ta_ngan END,
    mo_ta = CASE WHEN coalesce(p.mo_ta, '') !~ '[^[:space:]]' THEN m.mo_ta ELSE p.mo_ta END
FROM (VALUES
    ('khanest-yen-chung-duong-phen',
     'Yến chưng đường phèn KhaNest, hũ 70 ml.',
     'KhaNest kết hợp yến chưng với đường phèn tạo vị ngọt. Sản phẩm có hũ 70 ml bán lẻ, lốc 6 hũ và hộp quà 6 hũ để chọn theo nhu cầu.'),
    ('khanest-yen-tre-em-taurine-lysine',
     'Yến chưng KhaNest dòng trẻ em Taurine + Lysine.',
     'Phiên bản yến chưng Taurine + Lysine thuộc dòng sản phẩm dành cho trẻ em của KhaNest. Có thể chọn hũ lẻ hoặc lốc 6 hũ. Xem độ tuổi sử dụng và khẩu phần trên bao bì.'),
    ('khanest-yen-tre-em-canxi',
     'Yến chưng KhaNest dòng trẻ em Canxi, có hũ lẻ và lốc 6 hũ.',
     'Phiên bản Canxi thuộc dòng yến chưng dành cho trẻ em của KhaNest. Sản phẩm được bán theo hũ hoặc lốc 6 hũ. Thông tin về độ tuổi và khẩu phần được ghi trên bao bì.'),
    ('dtnest-yen-chung-duong-phen',
     'Yến chưng đường phèn DTNest, hũ 70 ml.',
     'Yến chưng DTNest vị đường phèn được đóng trong hũ 70 ml. Có hũ bán lẻ, lốc 6 hũ và khay 6 hũ bọc màng co.'),
    ('dtnest-hop-qua-yen-duong-phen',
     'Hộp quà DTNest gồm 6 hũ yến chưng đường phèn.',
     'Yến chưng đường phèn DTNest được đóng theo hộp quà 6 hũ. Quy cách này tiện để biếu tặng hoặc chia sẻ cùng gia đình.'),
    ('dtnest-yen-tre-em',
     'Yến chưng DTNest dòng trẻ em, hũ 70 ml.',
     'Yến chưng DTNest dòng trẻ em có hũ 70 ml bán lẻ, lốc 6 hũ, khay 6 hũ bọc màng co và hộp quà 6 hũ. Xem hướng dẫn trên nhãn để chọn khẩu phần phù hợp.'),
    ('dtnest-yen-khong-duong',
     'Yến chưng không đường DTNest, hũ 70 ml hoặc hộp quà 6 hũ.',
     'Phiên bản yến chưng không đường của DTNest có hũ 70 ml và hộp quà gồm 6 hũ. Có thể chọn hũ lẻ để dùng thử hoặc chọn hộp khi mua biếu tặng.'),
    ('dtnest-yen-tu-vi',
     'Yến chưng đường phèn tứ vị DTNest, hũ 70 ml.',
     'Phiên bản tứ vị của dòng yến chưng đường phèn DTNest có hũ 70 ml, lốc 6 hũ và hộp quà 6 hũ. Đây là lựa chọn khi muốn đổi vị trong cùng dòng sản phẩm.'),
    ('dtnest-yen-dong-trung-ha-thao',
     'Yến chưng đông trùng hạ thảo DTNest, hũ 70 ml.',
     'Yến chưng kết hợp đông trùng hạ thảo của DTNest có hũ lẻ 70 ml, lốc 6 hũ và hộp quà 6 hũ. Chọn quy cách theo số lượng cần dùng hoặc biếu tặng.'),
    ('dtnest-sua-yen-tre-em',
     'Thực phẩm bổ sung sữa yến DTNest dòng trẻ em, hũ 70 ml.',
     'Sữa yến DTNest dành cho trẻ em thuộc nhóm thực phẩm bổ sung. Có hũ 70 ml bán lẻ và khay 4 hũ bọc màng co. Xem hướng dẫn trên bao bì trước khi dùng.'),
    ('dtnest-yen-tuoi',
     'Yến tươi DTNest, quy cách thố 800 g.',
     'Yến tươi DTNest được bán theo thố 800 g, phù hợp khi cần chuẩn bị nhiều phần trong một lần. Xem hướng dẫn chế biến và bảo quản trên bao bì.'),
    ('okinawa-rong-nho-tach-nuoc',
     'Rong nho tách nước Okinawa, có hộp và túi zip.',
     'Chọn hộp 100 g chia 5 gói, hộp 240 g chia 12 gói hoặc túi zip 100 g. Rong nho có thể dùng kèm salad hoặc món cuốn sau khi chuẩn bị theo hướng dẫn trên bao bì.'),
    ('thach-thanh-rong-nho',
     'Thạch rong nho dạng thanh, có hộp 15 cây và gói theo khối lượng.',
     'Thạch rong nho dạng thanh có hộp 15 cây và các quy cách 500 g, 1.000 g. Có thể chọn hộp để chia từng thanh hoặc chọn theo khối lượng khi mua dùng chung.'),
    ('che-yen-chen',
     'Chè yến đóng chén, có phiên bản ngũ vị và rong nho.',
     'Chè yến được bán theo từng chén, với hai phiên bản là ngũ vị và rong nho. Có thể chọn từng loại để dùng riêng hoặc lấy cả hai để đổi vị.'),
    ('hop-che-yen-cao-cap',
     'Hộp chè yến kết hợp chén rong nho và chén ngũ vị.',
     'Hộp 2 chén gồm một chén rong nho và một chén ngũ vị. Quy cách Cao cấp và Premium đều có 4 chén, gồm hai chén mỗi loại.'),
    ('thach-mem-rong-nho-4-vi',
     'Thạch mềm rong nho, hộp phối 4 vị.',
     'Thạch rong nho có kết cấu mềm và được đóng theo hộp phối bốn vị. Quy cách này tiện để thử nhiều vị trong cùng một hộp hoặc chia sẻ khi ăn nhẹ.'),
    ('baby-joy-nuoc-trai-cay-yen-sao-rong-nho',
     'Nước trái cây yến sào rong nho Baby Joy, có 5 vị.',
     'Dòng nước trái cây Baby Joy kết hợp yến sào và rong nho. Có năm lựa chọn theo hộp gồm dâu, dưa lưới, xoài, vải và việt quất.')
) AS m (duong_dan, mo_ta_ngan, mo_ta)
WHERE p.duong_dan = m.duong_dan
  AND (coalesce(p.mo_ta_ngan, '') !~ '[^[:space:]]' OR coalesce(p.mo_ta, '') !~ '[^[:space:]]');

COMMIT;

-- Đối chiếu số dòng của ba bảng và số sản phẩm còn thiếu mô tả.
SELECT 'gio_hang' AS bang, count(*) AS so_dong FROM public.gio_hang
UNION ALL
SELECT 'chi_tiet_gio_hang', count(*) FROM public.chi_tiet_gio_hang
UNION ALL
SELECT 'danh_gia', count(*) FROM public.danh_gia
UNION ALL
SELECT 'san_pham_con_thieu_mo_ta', count(*)
FROM public.san_pham
WHERE coalesce(mo_ta_ngan, '') !~ '[^[:space:]]' OR coalesce(mo_ta, '') !~ '[^[:space:]]';
