# Khách hàng hủy đơn

Gọi `POST /api/cua-hang/don-hang/{code}/huy` với `{code}` là `ma_don_hang`. Dùng cookie phiên của cửa hàng, token CSRF như khi đặt hàng và các header `Accept: application/json`, `Content-Type: application/json`.

```json
{
  "ly_do_huy": "Tôi muốn đổi sản phẩm"
}
```

Lý do bắt buộc, tối đa 1.000 ký tự. Máy chủ tự xác định người hủy từ phiên.

## Điều kiện

- Đơn có tài khoản chỉ cho phép chính chủ đang đăng nhập hủy.
- Đơn khách vãng lai cho phép phiên đã đặt đơn hoặc phiên tra cứu đã xác minh OTP, còn hạn 15 phút. Tra cứu theo mã chỉ cấp quyền với đúng mã đó. Tra cứu theo số điện thoại chỉ cấp quyền với các đơn khách vãng lai của số đó. Dịch vụ OTP hiện mô phỏng trên localhost.
- Khách được hủy đơn `PENDING` hoặc `CONFIRMED` khi thanh toán là `UNPAID` hoặc `FAILED`. Quản trị viên còn có thể hủy ở `PROCESSING` qua API quản trị.
- Với payOS, mọi lần thanh toán phải chưa nhận tiền và không cần đối soát. Máy chủ kiểm tra và đóng liên kết đang mở trước khi hoàn kho. API `POST /api/cua-hang/thanh-toan/{code}/huy` chỉ đóng liên kết và giữ đơn.

## Phản hồi

Khi thành công, HTTP 200 trả cùng cấu trúc với `GET /api/cua-hang/don-hang/{code}`, bao gồm `order`, `items` và `history`. Đơn có `trang_thai = CANCELLED`, `ngay_huy` và `can_cancel = false`. Máy chủ lưu lý do trong đơn và nhật ký nội bộ. Gửi lại yêu cầu hợp lệ cho đơn đã hủy giữ nguyên lý do và thời gian hủy đầu tiên.

Dùng `order.can_cancel` ở phản hồi đặt hàng, chi tiết và `data[].can_cancel` ở danh sách tài khoản hoặc tra cứu để quyết định hiển thị nút hủy. Đây là trạng thái tại thời điểm đọc. Máy chủ kiểm tra lại khi nhận yêu cầu.

| HTTP | Cách xử lý |
| --- | --- |
| 404 | Kiểm tra mã đơn và quyền truy cập, đăng nhập hoặc xác minh lại OTP nếu phiên hết hạn. |
| 409 | Tải lại đơn và trạng thái thanh toán. Nếu thiếu lô gốc, liên hệ quản trị viên. |
| 422 | Kiểm tra trường `ly_do_huy` hoặc lỗi dữ liệu trong phản hồi. |
| 429 | Chờ trước khi thử lại. Giới hạn 6 yêu cầu hủy mỗi phút. |
| 503 | Chưa xác nhận được trạng thái payOS. Kiểm tra lại trước khi thử tiếp. |

Hoàn kho theo lô xuất, hoàn lượt voucher sản phẩm và vận chuyển, đổi trạng thái và ghi lịch sử cùng một giao dịch cơ sở dữ liệu. Việc đóng liên kết payOS diễn ra trước giao dịch. Nếu trạng thái đơn thay đổi hoặc hoàn kho thất bại, liên kết có thể đã đóng trong khi đơn vẫn còn hiệu lực. Khi đó tải lại trạng thái thanh toán và chỉ tạo lại liên kết nếu `canRetry` cho phép.

Không tự hoàn tiền hoặc gọi API hủy vận đơn GHN.
