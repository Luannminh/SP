-- Chạy sau khi đã có bảng public.quan_tri_vien.
BEGIN;

-- Giữ các khóa ngoại lịch sử. Tài khoản vai trò cũ chỉ được giữ ở trạng thái tắt.
UPDATE public.quan_tri_vien
SET vai_tro = 'ADMIN', dang_hoat_dong = false, ngay_cap_nhat = now()
WHERE vai_tro <> 'ADMIN';

ALTER TABLE public.quan_tri_vien
    ALTER COLUMN vai_tro SET DEFAULT 'ADMIN',
    DROP CONSTRAINT IF EXISTS quan_tri_vien_chi_vai_tro_admin;

ALTER TABLE public.quan_tri_vien
    ADD CONSTRAINT quan_tri_vien_chi_vai_tro_admin CHECK (vai_tro = 'ADMIN');

COMMIT;
