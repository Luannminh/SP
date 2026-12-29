# Quản lý voucher

Đăng nhập trang quản trị và chọn **Voucher** để mở `/admin/khuyen-mai`. Tìm theo mã hoặc tên và lọc theo trạng thái bật/tắt. Mã đang bật vẫn có thể chưa bắt đầu, hết hạn hoặc hết lượt.

Chọn **Thêm voucher** hoặc **Sửa** để nhập mức giảm, điều kiện và thời gian theo giờ Việt Nam. Để trống mức giảm tối đa hoặc giới hạn lượt dùng nếu không muốn giới hạn. Với mã đã gắn vào đơn hàng, dùng **Tắt** để ngừng áp dụng. Hệ thống vẫn giữ mã trên các đơn cũ.

Mỗi đơn dùng tối đa một mã **Tiền hàng** (`ORDER`) và một mã **Phí vận chuyển** (`SHIPPING`). Mã cũ mặc định giảm tiền hàng. Cả hai xét điều kiện đơn tối thiểu theo tiền hàng trước giảm, không tính phí vận chuyển.

Để tạo mã miễn phí vận chuyển, chọn **Phí vận chuyển** và giảm **100%**. Đặt mức giảm tối đa 30.000đ nếu muốn khách trả phần phí vượt 30.000đ. Mã giảm cố định cũng chỉ giảm tối đa bằng phí của phương thức khách chọn. Đơn đã miễn phí vận chuyển không dùng thêm mã vận chuyển.

Khi triển khai trên cơ sở dữ liệu đã có bảng `khuyen_mai` và `don_hang`, chạy `php artisan migrate --path=database/migrations/2026_12_17_150000_add_shipping_vouchers.php` trước khi dùng phiên bản này.

## Voucher của tôi

Khách đăng nhập vào `/tai-khoan?muc=voucher` để lưu mã, xem điều kiện và bỏ lưu. Mã đã lưu dùng chung trên các thiết bị của cùng tài khoản. Trang đặt hàng cho phép chọn mã đã lưu riêng cho tiền hàng và phí vận chuyển. Lưu mã không giữ lượt. Hệ thống vẫn kiểm tra lại điều kiện khi báo giá và đặt đơn.

Trong Admin → Voucher, chọn **Hiển thị trong mục “Voucher của tôi”** để giới thiệu mã đang còn hiệu lực và còn lượt cho mọi khách đăng nhập. Mặc định tùy chọn này tắt cho cả mã mới và mã cũ. Khách biết mã vẫn có thể nhập trực tiếp. Nếu đổi mã, khách cần lưu lại mã mới.

Khi triển khai ở môi trường khác, chạy `php artisan migrate --path=database/migrations/2026_12_24_100000_create_customer_vouchers.php` sau migration voucher vận chuyển. API theo phiên khách hàng dùng `GET /api/cua-hang/voucher`, `POST /api/cua-hang/voucher` với trường `ma` và `DELETE /api/cua-hang/voucher/{id}` để bỏ lưu.

## API voucher

Gửi JSON với `Accept: application/json`. Các API quản trị yêu cầu Bearer token có quyền admin.

| Phương thức | Đường dẫn | Kết quả |
| --- | --- | --- |
| GET | /api/admin/khuyen-mai?q=SALE&dang_hoat_dong=1&pham_vi_ap_dung=ORDER&page=1 | Tìm theo mã hoặc tên, 10 mã mỗi trang. Các bộ lọc đều tùy chọn |
| POST | /api/admin/khuyen-mai | Tạo mã, trả về 201 |
| GET | /api/admin/khuyen-mai/{id} | Xem chi tiết |
| PATCH | /api/admin/khuyen-mai/{id} | Chỉ gửi trường cần sửa |
| PATCH | /api/admin/khuyen-mai/{id}/trang-thai | Gửi `{"dang_hoat_dong":false}` để tắt, dùng true để bật |
| DELETE | /api/admin/khuyen-mai/{id} | 204 nếu đã xóa, 409 nếu đã dùng hoặc có đơn tham chiếu |

## Tạo voucher

```json
{
  "ma": "SALE10",
  "ten": "Giảm 10%",
  "pham_vi_ap_dung": "ORDER",
  "loai_giam_gia": "PERCENTAGE",
  "gia_tri_giam": 10,
  "gia_tri_don_toi_thieu": 200000,
  "muc_giam_toi_da": 50000,
  "gioi_han_su_dung": 100,
  "ngay_bat_dau": "2026-12-01T00:00:00+07:00",
  "ngay_ket_thuc": "2027-01-01T00:00:00+07:00",
  "dang_hoat_dong": true
}
```

Mã được chuyển thành chữ hoa. Dùng `FIXED_AMOUNT` để giảm số tiền nguyên đồng. Mức trần và giới hạn lượt dùng toàn hệ thống có thể đặt null. Mã có hiệu lực từ lúc bắt đầu đến trước lúc kết thúc. Gửi thời gian có múi giờ như mẫu hoặc dạng UTC kết thúc bằng Z.

## Kiểm tra và đặt hàng

Giữ cookie phiên giỏ hàng và gửi CSRF token như khi đặt hàng. Gọi `POST /api/cua-hang/khuyen-mai/kiem-tra` với khóa sản phẩm trong giỏ.

```json
{"items":["1:LE"],"ma_khuyen_mai":"SALE10","ma_khuyen_mai_van_chuyen":"SHIP30"}
```

`POST /api/cua-hang/dat-hang/bao-gia` nhận cùng dữ liệu và cho phép bỏ một hoặc cả hai mã. Khi bật GHN, cần gửi thêm `address`, `province_id`, `ward_id` để áp dụng mã vận chuyển. Báo giá trả về `subtotal` trước giảm, `tien_giam_gia`, `discounted_subtotal` sau giảm và hai bảng theo phương thức giao hàng. `shipping_discounts` là số tiền giảm phí, `shipping` là phí khách trả sau giảm.

Khi gọi `POST /api/cua-hang/dat-hang`, gửi lại các mã đã dùng và `expected_total = discounted_subtotal + shipping[phương thức đã chọn]`. Trên đơn hàng, `phi_van_chuyen` là phí sau giảm và `tien_giam_van_chuyen` lưu riêng số tiền đã giảm. Không trừ thêm khoản này khi lập hóa đơn hoặc thanh toán.

Máy chủ tính lại giá và kiểm tra lượt dùng trong giao dịch đặt hàng. Nếu nhận 422, kiểm tra `errors.ma_khuyen_mai`, `errors.ma_khuyen_mai_van_chuyen` hoặc `errors.expected_total` và lấy lại báo giá. Khi gửi lại cùng đơn, giữ nguyên phiên và `request_id`. Hủy đơn thành công hoàn một lượt cho mỗi mã đã dùng.
