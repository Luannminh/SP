BEGIN;
LOCK TABLE hinh_anh_san_pham IN SHARE ROW EXCLUSIVE MODE;

WITH anh(ma_sku, thu_tu) AS (
    VALUES ('BJVD', 1), ('BJVDL', 2), ('BJVX', 3), ('BJVV', 4), ('BJVVQ', 5)
), nguon AS (
    SELECT sp.id, '/image/AnhSanPham/BabyJoy/' || anh.ma_sku || '.jpg' AS url,
           sp.ten || ' - ' || bt.ten_bien_the AS mo_ta, anh.thu_tu
    FROM anh
    JOIN bien_the_san_pham bt ON bt.ma_sku = anh.ma_sku
    JOIN san_pham sp ON sp.id = bt.id_san_pham
    WHERE sp.duong_dan = 'baby-joy-nuoc-trai-cay-yen-sao-rong-nho'
    UNION ALL
    SELECT id, '/image/AnhSanPham/BabyJoy/hop-babyjoy.jpg', ten || ' - Mặt trước hộp', 6
    FROM san_pham
    WHERE duong_dan = 'baby-joy-nuoc-trai-cay-yen-sao-rong-nho'
)
INSERT INTO hinh_anh_san_pham
    (id_san_pham, url_hinh_anh, van_ban_thay_the, la_anh_chinh, thu_tu)
SELECT n.id, n.url, n.mo_ta, n.thu_tu = 1 AND NOT EXISTS (
    SELECT 1 FROM hinh_anh_san_pham h WHERE h.id_san_pham = n.id AND h.la_anh_chinh
), n.thu_tu
FROM nguon n
WHERE NOT EXISTS (
    SELECT 1 FROM hinh_anh_san_pham h WHERE h.id_san_pham = n.id AND h.url_hinh_anh = n.url
);
COMMIT;
