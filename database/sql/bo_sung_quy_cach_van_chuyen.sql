-- PostgreSQL. Chạy cả file trong một phiên. Đổi COMMIT cuối file thành ROLLBACK để xem thử.
-- Nguồn: Quy cách sp.xlsx, trang "quy cách" B4:I43 và "Sheet1" B4:E54.
-- Chỉ cập nhật theo ma_sku có sẵn. Giữ giá, tên, tồn kho, quy cách và khối lượng đã nhập.
-- Kích thước G:I được hiểu là kích thước THÙNG theo cột F. Lưu cm chính xác đến 1 mm.
-- Không dùng các số đo này làm kích thước một hũ, lốc hoặc một kiện hàng hỗn hợp.

BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.bien_the_san_pham
    ADD COLUMN IF NOT EXISTS ma_vach varchar(13),
    ADD COLUMN IF NOT EXISTS chieu_dai_thung_cm numeric(7,1) CHECK (chieu_dai_thung_cm > 0),
    ADD COLUMN IF NOT EXISTS chieu_rong_thung_cm numeric(7,1) CHECK (chieu_rong_thung_cm > 0),
    ADD COLUMN IF NOT EXISTS chieu_cao_thung_cm numeric(7,1) CHECK (chieu_cao_thung_cm > 0),
    ADD COLUMN IF NOT EXISTS khoi_luong_uoc_tinh boolean NOT NULL DEFAULT false;

-- Cột khoi_luong_gram đã tồn tại. Gram ở đây tính cho MỘT đơn vị bán lẻ gồm bao bì.
-- Hệ thống tự nhân hệ số khi bán thùng. Không nhân lại số hũ trong lốc/hộp.
-- Giả định để thử tính phí, chưa cân thực tế:
--   Hũ yến 150 g gồm khoảng 70 g sản phẩm và 80 g hũ/nắp.
--   Lốc 6 hũ cộng 50 g, khay 4 hoặc 6 hũ cộng 30 g, hộp quà 6 hũ cộng 250 g.
--   Chè 250 g/chén. Hộp 2 cộng 100 g, hộp 4 cộng 150 g, hộp Premium cộng 250 g.
--   TTRN 15 thanh x 20 g + 30 g. TM4V 12 gói x 50 g + 50 g.
--   Baby Joy thiếu số chai và dung tích. Tạm tính 1.200 g/hộp (12 kg/10 hộp).
-- Sau khi cân, cập nhật cả khoi_luong_gram và khoi_luong_uoc_tinh = false.
--
-- Không tự gán TRN3V, TRN500, TRN1000 cho TTRN, TTRN500, TTRN1000.
-- CYH4: dòng 33 ghi 4 chén ngũ vị, DB ghi 2 rong nho + 2 ngũ vị.
-- Chỉ khi xác nhận cùng sản phẩm mới thay 4 NULL đầu của CYH4 bằng
-- '8938548844690', 425, 365, 330. Các dòng thiếu mã hàng không dùng để ghép.
-- Mã Excel khác chưa có trong DB: DT-YS70, DT-YS70HQ, DTF175, DT-RH200, DT-RT35,
-- BKN-YDP702T1, KN-YKT702T1, KN-YKC702T1, BDT-YS702T1, BDT-YTV702T1, BDT-YDT702T1.

WITH nguon (ma_sku, ma_vach, dai_mm, rong_mm, cao_mm, gram_uoc_tinh) AS (
    VALUES
    ('KN-YDP70'   , '8938548844140',  345,  295,  245,  150), -- quy cách 4
    ('KN-YDP70L6' , '8938548844157',  335,  315,  235,  950), -- quy cách 5
    ('KN-YDP70HQ' , '8938548844164',  515,  375,  340, 1150), -- quy cách 6
    ('KN-YKT70'   , '8938548844201', NULL, NULL, NULL,  150), -- Sheet1 8
    ('KN-YKT70L6' , '8938548844218', NULL, NULL, NULL,  950), -- Sheet1 10
    ('KN-YKC70'   , '8938548844171', NULL, NULL, NULL,  150), -- Sheet1 11
    ('KN-YKC70L6' , '8938548844188', NULL, NULL, NULL,  950), -- Sheet1 13
    ('DT-YDP70'   , '8936150492254',  295,  237,  242,  150), -- quy cách 7
    ('DT-YDP70C'  , '8936150492858',  340,  340,  245,  930), -- quy cách 8
    ('DT-YDP70L6' , '8936150492384',  360,  325,  325,  950), -- quy cách 9
    ('DT-YDP70HQ' , '8936150492285',  355,  355,  325, 1150), -- quy cách 10
    ('DT-YK70'    , '8936150492322',  295,  237,  242,  150), -- quy cách 11
    ('DT-YK70C'   , '8936150492841',  340,  340,  245,  930), -- quy cách 12
    ('DT-YK70L6'  , '8936150492360',  360,  325,  325,  950), -- quy cách 13
    ('DT-YK70HQ'  , '8936150492315',  355,  355,  325, 1150), -- quy cách 14
    ('DT-YKD70'   , '8936150492704',  295,  237,  242,  150), -- quy cách 15
    ('DT-YKD70HQ' , '8936150493220',  355,  355,  325, 1150), -- quy cách 16
    ('DT-YTV70'   , '8936150492391',  295,  237,  242,  150), -- quy cách 19
    ('DT-YTV70L6' , '8936150492407',  360,  325,  325,  950), -- quy cách 20
    ('DT-YTV70HQ' , '8936150492537',  355,  355,  325, 1150), -- quy cách 21
    ('DT-YDT70'   , '8936150492414',  295,  237,  242,  150), -- quy cách 22
    ('DT-YDT70L6' , '8936150492421',  360,  325,  325,  950), -- quy cách 23
    ('DT-YDT70HQ' , '8936150492520',  355,  355,  325, 1150), -- quy cách 24
    ('DT-STK70'   , '8936150492698',  295,  237,  242,  150), -- quy cách 25
    ('DT-STK70C4' , '8936150493718',  340,  340,  245,  630), -- quy cách 26
    ('DT-YT800'   , '8936150492261', NULL, NULL, NULL, NULL), -- quy cách 27
    ('DT-RT100'   , '8936150492964',  450,  320,  400, NULL), -- quy cách 38
    ('DT-RH100'   , '8938505713014',  395,  270,  475, NULL), -- quy cách 39
    ('DT-RH240'   , '8936150492629',  395,  320,  540, NULL), -- quy cách 40
    ('TTRN'       , NULL           , NULL, NULL, NULL,  330), -- chỉ có trong DB
    ('CYRN'       , '8938548844683', NULL, NULL, NULL,  250), -- quy cách 28
    ('CYNV'       , '8938548844676', NULL, NULL, NULL,  250), -- quy cách 31
    ('HCYTT'      , NULL           , NULL, NULL, NULL, 1250), -- Sheet1 41
    ('CYH4'       , NULL           , NULL, NULL, NULL, 1150), -- quy cách 33 (chờ xác nhận loại chè)
    ('CYH2'       , NULL           , NULL, NULL, NULL,  600), -- chỉ có trong DB
    ('TM4V'       , '8938548844607',  455,  305,  385,  650), -- quy cách 34
    ('BJVD'       , NULL           , NULL, NULL, NULL, 1200), -- chỉ có trong DB
    ('BJVDL'      , NULL           , NULL, NULL, NULL, 1200), -- chỉ có trong DB
    ('BJVX'       , NULL           , NULL, NULL, NULL, 1200), -- chỉ có trong DB
    ('BJVV'       , NULL           , NULL, NULL, NULL, 1200), -- chỉ có trong DB
    ('BJVVQ'      , NULL           , NULL, NULL, NULL, 1200)  -- chỉ có trong DB
),
cap_nhat AS (
    UPDATE public.bien_the_san_pham AS v
    SET ma_vach = CASE WHEN NULLIF(btrim(v.ma_vach), '') IS NULL AND n.ma_vach IS NOT NULL
                       THEN n.ma_vach ELSE v.ma_vach END,
        chieu_dai_thung_cm  = COALESCE(v.chieu_dai_thung_cm,  n.dai_mm / 10.0),
        chieu_rong_thung_cm = COALESCE(v.chieu_rong_thung_cm, n.rong_mm / 10.0),
        chieu_cao_thung_cm  = COALESCE(v.chieu_cao_thung_cm,  n.cao_mm / 10.0),
        khoi_luong_gram = COALESCE(v.khoi_luong_gram, n.gram_uoc_tinh),
        khoi_luong_uoc_tinh = CASE WHEN v.khoi_luong_gram IS NULL AND n.gram_uoc_tinh IS NOT NULL
                                  THEN true ELSE v.khoi_luong_uoc_tinh END,
        ngay_cap_nhat = CURRENT_TIMESTAMP
    FROM nguon AS n
    WHERE v.ma_sku = n.ma_sku
      AND ((NULLIF(btrim(v.ma_vach), '') IS NULL AND n.ma_vach IS NOT NULL)
        OR (v.chieu_dai_thung_cm IS NULL AND n.dai_mm IS NOT NULL)
        OR (v.chieu_rong_thung_cm IS NULL AND n.rong_mm IS NOT NULL)
        OR (v.chieu_cao_thung_cm IS NULL AND n.cao_mm IS NOT NULL)
        OR (v.khoi_luong_gram IS NULL AND n.gram_uoc_tinh IS NOT NULL))
    RETURNING v.ma_sku
)
SELECT count(*) AS so_bien_the_da_cap_nhat FROM cap_nhat;

-- Kiểm tra sau cập nhật. Chạy lại khi dữ liệu không đổi sẽ cập nhật 0 dòng.
SELECT count(*) AS tong_bien_the,
       count(*) FILTER (WHERE khoi_luong_gram IS NULL) AS thieu_khoi_luong,
       count(*) FILTER (WHERE khoi_luong_uoc_tinh) AS can_can_lai,
       count(ma_vach) AS co_ma_vach,
       count(*) FILTER (WHERE chieu_dai_thung_cm IS NOT NULL
                          AND chieu_rong_thung_cm IS NOT NULL
                          AND chieu_cao_thung_cm IS NOT NULL) AS du_kich_thuoc_thung
FROM public.bien_the_san_pham;

SELECT ma_sku, ten_bien_the, don_vi_tinh, khoi_luong_gram, khoi_luong_uoc_tinh,
       ma_vach, quy_cach_dong_goi, chieu_dai_thung_cm, chieu_rong_thung_cm, chieu_cao_thung_cm
FROM public.bien_the_san_pham
ORDER BY id;

COMMIT;
