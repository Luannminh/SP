-- PostgreSQL. Checkout và sổ địa chỉ sử dụng mã, tên khu vực trên cả hai bảng.
-- Độc lập với script quy cách. Có thể thay COMMIT bằng ROLLBACK để xem thử.
-- Các cột mới cho phép NULL để giữ nguyên đơn hàng và địa chỉ cũ.
-- Không suy đoán mã địa bàn từ chuỗi địa chỉ hoặc gán mức thu hộ cho đơn lịch sử.

BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.dia_chi_khach_hang
    ADD COLUMN IF NOT EXISTS tinh_thanh varchar(255),
    ADD COLUMN IF NOT EXISTS phuong_xa varchar(255),
    ADD COLUMN IF NOT EXISTS ghn_province_id integer CHECK (ghn_province_id > 0),
    ADD COLUMN IF NOT EXISTS ghn_ward_id integer CHECK (ghn_ward_id > 0);

-- don_hang đã có tinh_thanh, phuong_xa, dia_chi_giao_hang và phi_van_chuyen.
-- Lưu riêng dữ liệu tại thời điểm báo phí hoặc tạo vận đơn, tránh phụ thuộc sổ địa chỉ.
-- Các khoản tiền tính bằng VND. NULL là chưa có dữ liệu, 0 là giá trị đã xác định.
ALTER TABLE public.don_hang
    ADD COLUMN IF NOT EXISTS ghn_province_id integer CHECK (ghn_province_id > 0),
    ADD COLUMN IF NOT EXISTS ghn_ward_id integer CHECK (ghn_ward_id > 0),
    ADD COLUMN IF NOT EXISTS ghn_service_type_id integer CHECK (ghn_service_type_id > 0),
    ADD COLUMN IF NOT EXISTS ghn_order_code varchar(50),
    ADD COLUMN IF NOT EXISTS ghn_weight_gram integer CHECK (ghn_weight_gram > 0),
    ADD COLUMN IF NOT EXISTS ghn_insurance_value bigint CHECK (ghn_insurance_value >= 0),
    ADD COLUMN IF NOT EXISTS ghn_cod_value bigint CHECK (ghn_cod_value >= 0),
    ADD COLUMN IF NOT EXISTS ghn_total_fee bigint CHECK (ghn_total_fee >= 0);

-- ghn_insurance_value là giá trị khai báo, ghn_cod_value là số tiền cần thu hộ.
-- ghn_total_fee là phí gốc GHN báo, phi_van_chuyen là phần khách thực trả.
-- Hiện checkout ghi mã và tên khu vực. Các trường vận đơn và chi phí dự phòng còn để trống.

COMMIT;
