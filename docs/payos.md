# Thanh toán QR payOS cho DT Webshop

Ứng dụng Laravel 12 phục vụ cả API và React 19 trên cùng origin. Checkout mặc định là COD. Khi GHN đang bật và backend có cấu hình payOS hợp lệ, người mua có thêm lựa chọn QR. Xem [SDK PHP chính thức](https://github.com/payOSHQ/payos-lib-php), [API](https://payos.vn/docs/api/) và [Webhook](https://payos.vn/docs/du-lieu-tra-ve/webhook/). Composer khóa `payos/payos` 2.0.1.

**payOS [chưa có sandbox riêng](https://payos.vn/docs/moi-truong-test/).** Chạy PHPUnit để thử luồng giả lập. Cấu hình khóa thật sẽ gửi yêu cầu tới dịch vụ thật, kể cả khi chạy Laravel trên localhost. Không chuyển tiền để chạy bộ test.

## 1. Chuẩn bị

1. Đăng ký trên [my.payos.vn](https://my.payos.vn/), xác minh cá nhân hoặc doanh nghiệp và liên kết tài khoản nhận tiền theo hướng dẫn của payOS.
2. Trong phần kênh thanh toán, tạo kênh riêng cho cửa hàng. Mở thông tin tích hợp của kênh để lấy Client ID, API Key và Checksum Key của cùng kênh. Giữ khóa ở backend. Nếu bị lộ, thay khóa và cập nhật cấu hình.
3. Dùng PostgreSQL đã có schema webshop, gồm `don_hang`, `chi_tiet_don_hang`, lịch sử, kho, giỏ hàng, khuyến mãi và enum `phuong_thuc_thanh_toan`. Migration Laravel gốc trong repo chưa tạo đầy đủ schema nghiệp vụ này. Với máy mới, cần khôi phục schema cửa hàng trước, xem thêm [GHN](ghn.md) và [voucher](vouchers.md).
4. Cài PHP 8.2+ có PDO PostgreSQL, Composer và Node theo README. Giữ nguyên `.env`, `APP_KEY`, kết nối DB và các thông số GHN đang hoạt động. Điền ba biến trống sau trong `.env` của Laravel. Không dùng tiền tố `VITE_`.

```dotenv
APP_URL=http://127.0.0.1:8000
GHN_ENABLED=true
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
```

Chạy trong thư mục gốc. Kiểm tra đúng môi trường trước khi migrate.

```sh
composer install
npm ci
php artisan config:clear
php artisan migrate --path=database/migrations/2026_12_17_130000_create_payments.php --pretend
php artisan migrate --path=database/migrations/2026_12_17_130000_create_payments.php
php artisan serve --host=127.0.0.1 --port=8000
```

Mở hai terminal khác, chạy `npm run dev` và `php artisan schedule:work`. Mở website bằng đúng `APP_URL` để dùng cùng cookie sau khi quay về. Vite phục vụ tài nguyên trong chế độ dev. Có thể dùng `npm run build` thay cho máy chủ Vite.

## 2. URL và webhook

* Backend đặt cả `returnUrl` và `cancelUrl` thành `{APP_URL}/thanh-toan/{ma_don_hang}`. Đường dẫn chỉ dùng để mở trang kết quả. React bỏ qua mọi tham số giao dịch do trình duyệt gửi và hỏi lại backend mỗi 4 giây trong khoảng 60 giây khi còn chờ. Sau đó có thể bấm kiểm tra lại.
* Trên kênh payOS, đặt Webhook URL là `https://<ten-mien>/api/payments/webhook`. Cho phép POST JSON trực tiếp, giữ nguyên nội dung và chữ ký. Không đặt sau trang đăng nhập hay chuyển tiếp 302. Xác nhận đăng ký khi payOS nhận HTTP 2xx cho mẫu có chữ ký hợp lệ.
* Với localhost, cài [ngrok](https://ngrok.com/docs/getting-started/), cấu hình authtoken riêng trên máy và chạy `ngrok http 8000`. Dùng URL HTTPS được cấp nối với `/api/payments/webhook`. Chỉ mở tunnel tới môi trường học tập cô lập, tắt debug, giới hạn ingress cho đường dẫn webhook và tắt ghi nội dung nhạy cảm. Không công khai OTP demo hoặc giao diện quản trị. Giữ APP_URL local khi mua hàng bằng trình duyệt local. Cập nhật URL webhook khi tunnel thay đổi và đóng khi xong.
* Không gửi dữ liệu tài khoản người trả lên frontend. Không ghi toàn bộ request/response của payOS vào log, APM, Postman workspace hay bản ghi tunnel.

## 3. API và Postman

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| POST | `/api/cua-hang/dat-hang/bao-gia` | Báo tiền hàng, giảm giá, phí và khả năng dùng payOS |
| POST | `/api/cua-hang/dat-hang/otp` | Xác minh khách vãng lai theo luồng gốc |
| POST | `/api/cua-hang/dat-hang` | Tạo đơn, tạo lần thanh toán đầu nếu chọn PAYOS |
| POST | `/api/cua-hang/dat-hang/tra-cuu` | Khôi phục mã đơn bằng `request_id` trong cùng phiên |
| GET | `/api/cua-hang/thanh-toan/{code}` | Trạng thái và đối soát yêu cầu đang chờ |
| POST | `/api/cua-hang/thanh-toan/{code}/huy` | Hủy liên kết còn hiệu lực, giữ đơn |
| POST | `/api/cua-hang/thanh-toan/{code}/thu-lai` | Xác minh lần cũ, thử lại cùng đơn nếu đủ điều kiện |
| POST | `/api/payments/webhook` | Nhận webhook ký bởi payOS, không yêu cầu phiên khách |
| GET | `/api/cua-hang/don-hang/{code}` | Chi tiết đơn của khách |
| GET | `/api/admin/don-hang/{id}` | Chi tiết, lịch sử lần thanh toán và từng giao dịch |
| PATCH | `/api/admin/don-hang/{id}/trang-thai` | Cập nhật quy trình xử lý nội bộ |
| POST | `/api/admin/don-hang/{id}/thu-cod` | Xác nhận riêng khi đơn COD đã giao |

Trong Postman đặt `Accept: application/json` và `Content-Type: application/json`. Với API cửa hàng, giữ cookie của cùng phiên. GET trang chủ để nhận cookie, gửi giá trị cookie `XSRF-TOKEN` đã URL-decode qua header `X-XSRF-TOKEN` khi POST. Đăng nhập bằng luồng cửa hàng hoặc dùng OTP checkout local. Các API admin cần Bearer token Sanctum có quyền admin.

1. Dùng giỏ hàng của chính phiên đó. GET `/api/cua-hang/gio-hang` lấy khóa mục. Dùng `GET /api/cua-hang/dat-hang/khu-vuc` rồi thêm `?province_id=...` để lấy mã phường. POST báo giá với `items`, `address`, `province_id`, `ward_id` và mã giảm giá nếu có.
2. Nếu chưa đăng nhập, POST OTP kèm tên, điện thoại, địa chỉ và mục hàng. Mẫu bên dưới dùng giá trị minh họa. Thay chúng bằng dữ liệu thử hợp lệ của phiên. Điền `expected_total` bằng tổng `discounted_subtotal + shipping.standard`. Giữ nguyên UUID khi gửi lại cùng lượt. Chỉ tạo link bằng khóa thật khi đã được phép.

```json
{
  "items": ["1:LE"],
  "address": "15 Thùy Vân",
  "province_id": 10,
  "ward_id": 20,
  "name": "Khách thử",
  "phone": "0900000000",
  "payment": "PAYOS",
  "shipping": "standard",
  "ma_khuyen_mai": null,
  "expected_total": 114000,
  "request_id": "9dedcac2-fb85-4e09-9f31-3ae4dc8eca74",
  "otp": "000000"
}
```

3. Đọc `order.ma_don_hang` làm `{code}`. Với PAYOS, HTTP 201 xác nhận đơn đã lưu. Nếu `payment.checkoutUrl` trống, kiểm tra trạng thái cùng mã. Không tạo UUID khác để xử lý timeout. POST hủy hoặc thử lại với `{"id": 1}` trong đó id là **id lần thanh toán hiện tại** từ GET trạng thái. Thử đổi tổng trước khi tạo đơn để kiểm tra 422, dùng phiên khác để kiểm tra 404.
4. POST `{"data":{},"signature":"invalid"}` vào webhook phải trả 400. Dùng PHPUnit để kiểm tra chữ ký hợp lệ, giao dịch trùng, thiếu, thừa, chậm và mạng lỗi. Không đưa checksum key vào Postman. Mẫu sao chép từ tài liệu không có chữ ký ứng với kênh riêng.

## 4. Luồng xử lý và đối soát

```mermaid
sequenceDiagram
    participant C as Khách hàng
    participant L as Laravel
    participant G as GHN
    participant D as PostgreSQL
    participant P as payOS
    C->>L: Đặt đơn với UUID và mục giỏ hàng
    L->>G: Tra khu vực và báo phí
    G-->>L: Phí giao hàng
    L->>D: Khóa giỏ, giá, kho, voucher và lưu đơn
    alt COD
        L-->>C: Đã đặt đơn
    else PAYOS
        L->>D: Lưu lần thanh toán trong cùng transaction
        L->>P: Tạo liên kết sau commit
        P-->>L: ID và checkoutUrl
        L-->>C: Chuyển đến Hosted Checkout
        P->>L: Webhook có chữ ký
        L->>D: Khóa đơn, ghi giao dịch, xác nhận nếu khớp
        C->>L: Đọc kết quả
        L->>P: Truy vấn khi cần đối soát
        L-->>C: Trạng thái đã xác minh
    end
```

* Giá và lượng giữ theo chi tiết đơn. Phí thực thu ở `phi_van_chuyen`, miễn phí theo ngưỡng hiện tại trước giảm giá. PostgreSQL tính `tong_tien = tien_hang + phi_van_chuyen - tien_giam_gia`. Thử lại giữ nguyên giá, kho và lượt voucher. Không tạo, hủy hoặc theo dõi vận đơn.
* `don_hang.trang_thai` vẫn là quy trình nội bộ, bắt đầu ở PENDING. `trang_thai_thanh_toan` của đơn dùng enum gốc UNPAID, FAILED, PAID, REFUNDED. `ngay_thanh_toan` lưu thời gian xác nhận. Đơn cũ không có thời gian xác thực được để trống. Admin hủy đơn theo điều kiện có sẵn để hoàn tồn và lượt voucher. Hết hạn link vẫn giữ đơn để khách có thể thử lại. Không tự hoàn tiền hay tự xác nhận thu COD.
* `thanh_toan` lưu mỗi lần thử 15 phút, mã số duy nhất, số VND nguyên BIGINT, ID liên kết, URL, thời gian, cờ đối soát và trạng thái PENDING, PAID, FAILED, CANCELLED hoặc EXPIRED. Index duy nhất có điều kiện giới hạn một dòng PENDING hoặc PAID mỗi đơn. `giao_dich_thanh_toan` giữ từng tham chiếu duy nhất. Hai bảng có FK hạn chế xóa. Migration chỉ tiến, muốn thay đổi tiếp cần migration bảo toàn lịch sử.
* Chỉ xác nhận khi giao dịch đã xác minh cộng đủ đúng tổng, đúng liên kết và còn hợp lệ. Không cộng lần nữa số tổng payOS báo. Thiếu tiền sẽ chặn tạo QR mới trong khi chờ dữ liệu bổ sung. Dư tiền, tiền đến trễ, giao dịch của lần cũ hoặc đơn đã hủy cần kiểm tra trong chi tiết quản trị. PAID không bị hạ cấp. Không chuyển thêm tiền để xử lý sai lệch.
* `php artisan payos:sync` kiểm tra tối đa 50 yêu cầu mỗi lượt, ưu tiên dòng lâu chưa kiểm tra. Bao gồm yêu cầu chờ và kiểm tra lại định kỳ các lần đã đóng trong ngày đầu. Dùng `php artisan payos:sync <ma_thanh_toan>` để kiểm tra một mã số bất kỳ. Lệnh có thể gửi yêu cầu chưa gửi sau sự cố hoặc đóng link hết hiệu lực. Kiểm tra đúng môi trường trước khi chạy. Khi chưa rõ kết quả tạo link, tra theo mã đã lưu. Không cấp link mới khi chưa xác minh được lần trước.
* Nếu đã nhận tiền bất thường, đối chiếu mã thanh toán, mã giao dịch, thời gian và số tiền với kênh payOS. Xử lý thủ công qua người phụ trách. Hệ thống không tự hoàn, không có nút đánh dấu đã trả online.

## 5. Kiểm thử và triển khai

```sh
php vendor/bin/phpunit
php vendor/bin/pint --test app/Services/PayOSGateway.php app/Services/PaymentLedger.php app/Services/PaymentService.php
npm run build
```

PHPUnit dùng SQLite trong RAM cho các fixture thanh toán và HTTP giả lập với SDK thật. Kiểm tra trên môi trường tách biệt trước khi triển khai. Dùng `composer install --no-dev --optimize-autoloader`, `npm ci`, `npm run build`, sao lưu DB, áp dụng migration đã xem trước với `--force` trên đúng DB triển khai, rồi `php artisan config:cache`. Trỏ web root tới `public`, buộc HTTPS ở proxy, đặt `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://<ten-mien>`, `SESSION_SECURE_COOKIE=true` và SameSite Lax. Chỉ tin proxy đã cấu hình. Dùng kho cache và session chung hỗ trợ khóa khi có nhiều máy chủ. Đặt cron chạy `php artisan schedule:run` mỗi phút từ thư mục dự án theo [Laravel Scheduler](https://laravel.com/docs/12.x/scheduling). Xác nhận lại webhook HTTPS và theo dõi log, lỗi đồng bộ, cảnh báo phụ thuộc.

**Điều kiện trước khi mở cho khách thật** — `StoreOtp` hiện chỉ mô phỏng local cho IP loopback. Cần dịch vụ OTP thực và đánh giá các cảnh báo `composer audit` trước khi triển khai công khai. Không mở giới hạn OTP demo trên production.

| Hiện tượng | Cách xử lý |
| --- | --- |
| Không chọn được payOS | Kiểm tra ba biến, APP_URL, HTTPS production, GHN_ENABLED và cache cấu hình. Đơn 0 đồng chọn COD. |
| 419, 404 | Kiểm tra cookie, CSRF, cùng host và phiên chủ đơn. Khách vãng lai mất phiên cần liên hệ cửa hàng. |
| 409, 422 | Đọc lại trạng thái và id lần mới nhất, kiểm tra giỏ, mã giảm giá, tồn kho và báo giá GHN. |
| 429, timeout, chưa xác nhận | Chờ giới hạn, kiểm tra scheduler, webhook, DNS và TLS. Không đặt đơn khác khi đã chuyển khoản. |
| Webhook trả 400 | Kiểm tra đúng kênh, raw JSON, chữ ký, đường dẫn và proxy. Không tắt xác minh. |
| Không có bảng hoặc enum | Khôi phục schema nghiệp vụ trước và kiểm tra `php artisan migrate:status`. Không reset DB. |

## 6. Danh sách tệp tích hợp

Các đường dẫn bên dưới tính từ thư mục gốc dự án.

| Nhóm | Tạo mới | Cập nhật |
| --- | --- | --- |
| SDK, cấu hình | `config/cors.php` | `.env.example`, `composer.json`, `composer.lock`, `config/services.php`, `bootstrap/app.php` |
| Database | `database/migrations/2026_12_17_130000_create_payments.php` | |
| Controllers | `app/Http/Controllers/Api/PaymentController.php` | `app/Http/Controllers/Api/CheckoutController.php`, `app/Http/Controllers/Api/Admin/OrderController.php` |
| Services | `app/Services/PayOSGateway.php`, `app/Services/PaymentService.php`, `app/Services/PaymentLedger.php` | `app/Services/StoreCart.php` |
| API và đối soát | `app/Console/Commands/SyncPayments.php` | `routes/api.php`, `routes/web.php`, `routes/console.php` |
| React và CSS | `resources/js/pages/PaymentPage.jsx` | `resources/js/pages/Storefront.jsx`, `resources/js/pages/ShoppingPages.jsx`, `resources/js/pages/CustomerPages.jsx`, `resources/js/pages/AdminOperations.jsx`, `resources/js/services/shop.js`, `resources/css/shopping.css` |
| Kiểm thử | `tests/Feature/PaymentTest.php` | `tests/Feature/VoucherTest.php` |
| Hướng dẫn | `docs/payos.md` | `README.md` |
