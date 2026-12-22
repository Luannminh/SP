# Hướng dẫn cài đặt và chạy dự án

Dự án sử dụng Laravel kết hợp React.js và Blade trong cùng một project. PostgreSQL được sử dụng để phát triển và kiểm thử trên máy local; Supabase là cơ sở dữ liệu dự kiến sử dụng khi triển khai online.


Mặc định, cửa hàng dùng bảng phí vận chuyển có sẵn và thu tiền khi giao hàng (COD). Để tính phí theo địa chỉ và cho khách thanh toán QR, xem [tính phí vận chuyển với GHN](docs/ghn.md) và [thanh toán COD và payOS](docs/payos.md).

## 1. Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript, React.js 19, Bootstrap 5 |
| Backend | PHP, Laravel 12 |
| Template engine | Blade |
| Build tool | Vite 7, @vitejs/plugin-react 5 |
| Database | PostgreSQL, Supabase |
| Quản lý database | pgAdmin 4 |
| API | RESTful API, Axios |
| Version control | Git, GitHub |
| Môi trường phát triển | XAMPP, Composer, Node.js, npm |

## 2. Yêu cầu môi trường

Hướng dẫn này dành cho Windows, sử dụng PowerShell hoặc Terminal trong VS Code.

| Công cụ | Yêu cầu | Tải xuống |
| --- | --- | --- |
| XAMPP / PHP | PHP 8.2 trở lên, tương thích với composer.json | [XAMPP](https://www.apachefriends.org/download.html) |
| Composer | 2.x | [Composer](https://getcomposer.org/download/) |
| Node.js | 22 LTS, từ 22.12 trở lên hoặc LTS tương thích | [Node.js](https://nodejs.org/en/download) |
| PostgreSQL | Phiên bản tương thích với dự án | [PostgreSQL](https://www.postgresql.org/download/windows/) |
| pgAdmin | pgAdmin 4 (có thể đi kèm bộ cài PostgreSQL) | [pgAdmin](https://www.pgadmin.org/download/) |
| Git | Đã cài đặt | [Git](https://git-scm.com/downloads) |
| VS Code | Khuyến nghị | [VS Code](https://code.visualstudio.com/download) |
| Postman | Không bắt buộc, dùng để test API | [Postman](https://www.postman.com/downloads/) |

### 2.1. Cấu hình PHP

Nếu sử dụng XAMPP, thêm `C:\xampp\php` vào biến môi trường `Path` của Windows. Khi cài Composer, chọn PHP executable là `C:\xampp\php\php.exe` nếu được yêu cầu.

Mở terminal mới và kiểm tra:

```powershell
php -v
composer -V
node -v
npm -v
git --version
php --ini
```

Mở file `php.ini` được hiển thị bởi `php --ini` (thường là `C:\xampp\php\php.ini`). Bỏ dấu `;` ở đầu các dòng sau nếu chưa bật:

```ini
extension=curl
extension=fileinfo
extension=mbstring
extension=openssl
extension=pdo_pgsql
extension=pgsql
extension=zip
```

Kiểm tra driver PostgreSQL:

```powershell
php -m | findstr pgsql
```

Kết quả cần có `pdo_pgsql` và `pgsql`. Nếu đang chạy PHP server, hãy khởi động lại sau khi sửa cấu hình.

> XAMPP được sử dụng để cung cấp PHP. Không cần Start Apache hoặc MySQL khi chạy Laravel bằng Artisan và sử dụng PostgreSQL.

## 3. Clone mã nguồn

Sao chép URL repository từ nút **Code** trên GitHub và thay URL mẫu bên dưới bằng URL thực tế. Đảm bảo bạn đã được cấp quyền nếu repository ở chế độ private.

```powershell
git clone https://github.com/USERNAME/my-project.git
cd my-project
```

Tất cả lệnh tiếp theo được thực hiện tại thư mục gốc dự án (nơi có file `artisan`, `composer.json` và `package.json`).

## 4. Cài đặt thư viện

```powershell
composer install
npm ci
```

`composer install` và `npm ci` sử dụng các phiên bản đã được khóa trong `composer.lock` và `package-lock.json`. Không cần khởi tạo Laravel hoặc cài từng thư viện React lại từ đầu.

Nếu repository chưa có `package-lock.json`, sử dụng `npm install` thay cho `npm ci` và thống nhất với nhóm việc bổ sung file lock.

## 5. Tạo database PostgreSQL local

1. Cài PostgreSQL Server và pgAdmin 4. Trong quá trình cài, đặt mật khẩu cho tài khoản `postgres` và giữ port mặc định `5432` nếu chưa bị sử dụng.
2. Mở pgAdmin 4. Nếu chưa có server local, chuột phải vào **Servers > Register > Server**.
3. Nhập tên `PostgreSQL Local` tại tab General. Tại tab Connection, nhập thông tin sau:

| Trường | Giá trị |
| --- | --- |
| Host name/address | 127.0.0.1 |
| Port | 5432 |
| Maintenance database | postgres |
| Username | postgres |
| Password | Mật khẩu đã đặt khi cài PostgreSQL |

4. Nhấn Save. Chuột phải vào **Databases > Create > Database**.
5. Nhập tên `my_project`, Owner là `postgres`, sau đó nhấn Save.

Có thể thay tên database, miễn là trùng với cấu hình `.env` ở bước tiếp theo.

## 6. Cấu hình biến môi trường

Tạo file `.env` từ file mẫu nếu chưa có:

```powershell
Copy-Item .env.example .env
php artisan key:generate
```

Không ghi đè `.env` hoặc tạo lại APP_KEY nếu đã cấu hình dự án trước đó.

Mở `.env`, chỉnh sửa các biến sau (giữ nguyên các cấu hình khác):

```ini
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=my_project
DB_USERNAME=postgres
DB_PASSWORD="your_password"
DB_SSLMODE=prefer
```

Thay `your_password` bằng mật khẩu PostgreSQL trên máy của bạn. Nếu có `DB_URL` cũ, hãy bỏ cấu hình đó để tránh ghi đè thông tin kết nối. Không chia sẻ file `.env` hoặc đưa mật khẩu lên GitHub.

### 6.1. Tính phí vận chuyển với GHN

Giữ `GHN_ENABLED=false` nếu dùng bảng phí có sẵn. Để thử tính phí qua GHN, cập nhật các biến sau trong `.env` của Laravel.

```dotenv
GHN_ENABLED=true
GHN_SANDBOX=true
GHN_TOKEN=
GHN_SHOP_ID=
GHN_DEFAULT_UNIT_WEIGHT_GRAMS=0
```

- Điền token và mã cửa hàng thuộc cùng tài khoản thử nghiệm. Lấy `GHN_SHOP_ID` từ trường `_id` của cửa hàng đang hoạt động trong [danh sách shop GHN](https://developer.ghn.vn/vi/docs/shop/get-shop). Kiểm tra địa chỉ lấy hàng đã đăng ký với GHN.
- Cập nhật `khoi_luong_gram` của từng biến thể theo khối lượng **một đơn vị bán lẻ gồm cả bao bì**. Hệ thống tự nhân với số lượng và hệ số quy đổi thùng. Giá trị dự phòng `0` chặn báo giá nếu thiếu khối lượng. Chỉ đặt số gram dương khi chấp nhận dùng ước tính chung.
- Khi đã bật GHN, lỗi kết nối hoặc thiếu cấu hình sẽ dừng báo giá để khách thử lại. Hệ thống hiện tính phí cho một kiện và chưa tạo vận đơn. Xem [cách tìm biến thể thiếu khối lượng và giới hạn tính phí](docs/ghn.md#dữ-liệu-hàng-hóa).

### 6.2. Thanh toán QR với payOS

Giữ trống ba biến dưới đây nếu chỉ dùng COD. Để bật QR, đặt `GHN_ENABLED=true`, dùng đúng `APP_URL` của website và điền thông tin của **cùng một kênh thanh toán** đã liên kết tài khoản nhận tiền trên [my.payos.vn](https://my.payos.vn/).

```dotenv
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
```

> **payOS dùng dịch vụ thật kể cả trên localhost.** `GHN_SANDBOX=true` chỉ áp dụng cho GHN. Dùng PHPUnit ở mục 8 để kiểm thử giả lập mà không cần chuyển tiền.

Giữ token GHN và khóa payOS ở backend, không đặt tiền tố `VITE_` hoặc ghi khóa vào Git, Postman hay log. Chạy `php artisan config:clear` sau khi sửa `.env` trên máy local.

## 7. Khởi tạo cấu trúc database

**Các migration trong dự án chưa tạo đầy đủ schema cửa hàng.** Nếu vừa tạo database trống ở bước 5, hãy khôi phục schema PostgreSQL của cửa hàng trước khi chạy migration. Cần có các bảng địa chỉ, sản phẩm, giỏ hàng, đơn hàng, lịch sử, kho, khuyến mãi và enum `phuong_thuc_thanh_toan`.

Kiểm tra đúng database và các migration đã chạy trước khi thay đổi dữ liệu.

```powershell
php artisan config:clear
php artisan db:show
php artisan migrate:status
```

Nếu `migrate:status` báo chưa có bảng `migrations`, hãy kiểm tra schema vừa khôi phục và lịch sử migration trước khi tiếp tục.

1. Trong Query Tool của pgAdmin, mở và chạy [SQL bổ sung thông tin GHN](database/sql/bo_sung_thong_tin_ghn.sql). Sổ địa chỉ và trang đặt hàng cần các cột này trên `dia_chi_khach_hang` và `don_hang` **kể cả khi tắt GHN**. Script bỏ qua các cột đã có.
2. Xem trước [migration thanh toán](database/migrations/2026_12_17_130000_create_payments.php) nếu chưa áp dụng. Migration này bổ sung phương thức `PAYOS`, ngày thanh toán và hai bảng `thanh_toan`, `giao_dich_thanh_toan`. Sao lưu database có dữ liệu trước khi chạy vì migration này chỉ hỗ trợ nâng cấp.

```powershell
php artisan migrate --path=database/migrations/2026_12_17_130000_create_payments.php --pretend
```

Sau khi kiểm tra, chạy các migration còn thiếu, bao gồm cả thanh toán và [voucher vận chuyển](docs/vouchers.md).

```powershell
php artisan migrate
```

Nếu dự án có Seeder và nhóm yêu cầu tạo dữ liệu mẫu, chạy thêm:

```powershell
php artisan db:seed
```

Kiểm tra trong pgAdmin 4 tại **Databases > my_project > Schemas > public > Tables**, nhấn Refresh để xem các bảng vừa tạo.

> Không chạy `php artisan migrate:fresh` trên database chứa dữ liệu cần giữ lại vì lệnh này xóa toàn bộ bảng trước khi tạo lại.

## 8. Khởi chạy hệ thống

Đảm bảo PostgreSQL Server đang hoạt động. Mở hai terminal riêng biệt tại thư mục gốc dự án.

**Terminal 1 — Laravel Backend**

```powershell
php artisan serve
```

**Terminal 2 — Vite Frontend**

```powershell
npm run dev
```

**Terminal 3 — Đối soát tự động khi dùng payOS**

```powershell
php artisan schedule:work
```

Giữ các terminal hoạt động và truy cập [http://127.0.0.1:8000](http://127.0.0.1:8000). Dùng đúng host và port trong `APP_URL` để giữ phiên khi khách quay về từ payOS.

| Dịch vụ | Địa chỉ mặc định |
| --- | --- |
| Laravel / Website | http://127.0.0.1:8000 |
| Vite dev server | http://localhost:5173 |
| PostgreSQL | 127.0.0.1:5432 |

React được tích hợp vào Blade nên truy cập website qua Laravel (port 8000), không truy cập trực tiếp port Vite. Nếu terminal thông báo port khác, sử dụng địa chỉ thực tế được in ra.

### 8.1. Webhook và đối soát payOS

- Trên kênh payOS, đặt Webhook URL là `https://<ten-mien>/api/payments/webhook`. Cho phép POST JSON trực tiếp, giữ nguyên nội dung và chữ ký, tránh chuyển hướng hoặc yêu cầu đăng nhập. Kiểm tra payOS nhận HTTP 2xx khi gửi mẫu có chữ ký hợp lệ.
- Khi thử trên localhost, giữ `APP_URL` local. Nếu dùng tunnel HTTPS, chỉ mở đường dẫn webhook trên môi trường cô lập, đặt `APP_DEBUG=false` và tắt tính năng ghi lại nội dung yêu cầu. Xem [hướng dẫn ngrok và đăng ký webhook](docs/payos.md#2-url-và-webhook).
- Cả `returnUrl` và `cancelUrl` đều mở `{APP_URL}/thanh-toan/{ma_don_hang}`. Trang kết quả hỏi lại backend mỗi 4 giây trong khoảng 60 giây. Backend xác nhận thanh toán sau khi xác minh giao dịch đúng liên kết, đúng tổng tiền và còn hiệu lực.
- Scheduler chạy `php artisan payos:sync` mỗi phút, tối đa 50 lần thanh toán mỗi lượt. Để kiểm tra riêng một lần, dùng `php artisan payos:sync <ma_thanh_toan>` với mã số thanh toán. Kiểm tra đúng môi trường vì lệnh có thể gửi yêu cầu tạo liên kết hoặc đóng liên kết hết hạn.

### 8.2. Kiểm tra API và luồng đặt hàng

```powershell
php artisan route:list --path=api
```

Nếu route kiểm tra `/api/health` đã được triển khai, truy cập `http://127.0.0.1:8000/api/health` hoặc gửi GET request bằng Postman. Kết quả dự kiến là JSON thông báo API đang hoạt động.

Các đường dẫn trong bảng dùng tiền tố `/api/cua-hang`. Khi thử bằng Postman, giữ cookie của phiên có giỏ hàng và gửi giá trị cookie `XSRF-TOKEN` đã giải mã URL qua header `X-XSRF-TOKEN` khi POST.

| Bước | API và kết quả cần kiểm tra |
| --- | --- |
| Chọn địa chỉ | Khi bật GHN, gọi `GET /dat-hang/khu-vuc` để lấy tỉnh/thành, thêm `?province_id=...` để lấy phường/xã. Chọn lại khu vực cho địa chỉ cũ thiếu mã. |
| Báo giá | Gửi `POST /dat-hang/bao-gia` với `items`, `address` và `province_id`, `ward_id` nếu bật GHN. Khi tắt GHN, dùng `tinh_thanh`, `phuong_xa` thay cho hai mã. Kiểm tra `payos` và phí vận chuyển trong phản hồi. |
| Đặt hàng | Khách vãng lai yêu cầu OTP qua `POST /dat-hang/otp`. Gửi cùng địa chỉ và mục hàng đến `POST /dat-hang`. Khi bật GHN, dùng `shipping=standard` và `expected_total = discounted_subtotal + shipping.standard`. Chọn `payment=COD` hoặc `payment=PAYOS` nếu khả dụng và tổng tiền lớn hơn 0. |
| Tra cứu | HTTP 201 từ `POST /dat-hang` chỉ xác nhận đơn đã lưu. Nếu mất phản hồi, giữ nguyên `request_id` (UUID) và gọi `POST /dat-hang/tra-cuu` trong cùng phiên. Dùng `order.ma_don_hang` làm `{code}` để gọi `GET /thanh-toan/{code}` kiểm tra thanh toán QR. |

Trang đặt hàng tự chọn địa chỉ mặc định nếu có. Khách đã đăng nhập có thể gửi `save_address=true` để lưu địa chỉ mới khi đặt đơn thành công và thêm `make_default=true` để đặt làm mặc định. Sửa sổ địa chỉ sau đó không thay đổi địa chỉ trên đơn đã đặt.

Khi bật GHN, `shipping=[]` nghĩa là chưa có báo giá. Phí `shipping.standard` bằng 0 nếu tiền hàng trước giảm từ 1.000.000 đồng. Nếu tổng thay đổi, lấy báo giá mới và để khách xác nhận lại.

Liên kết payOS có hiệu lực 15 phút. Hủy liên kết hoặc hết hạn vẫn giữ đơn. Gửi `POST /thanh-toan/{code}/huy` hoặc `POST /thanh-toan/{code}/thu-lai` với `id` của lần thanh toán hiện tại. Nếu tiền đến trễ, thiếu hoặc thừa, kiểm tra lịch sử trong trang quản trị trước khi xử lý. Hệ thống không tự hoàn tiền. Với COD, quản trị viên xác nhận thu tiền riêng sau khi giao hàng.

Xem [cách lưu địa chỉ và mẫu báo giá GHN](docs/ghn.md#địa-chỉ-giao-hàng) và [mẫu yêu cầu đặt hàng, kiểm tra webhook trong Postman](docs/payos.md#3-api-và-postman).

### 8.3. Kiểm thử giả lập

Bật `pdo_sqlite` trong PHP để chạy các bài kiểm thử thanh toán dùng SQLite trong bộ nhớ. Chạy hai nhóm kiểm thử với HTTP giả lập từ thư mục gốc.

```powershell
php vendor/bin/phpunit --filter "GhnShippingTest|PaymentTest"
```

## 9. Cấu trúc thư mục

Cấu trúc định hướng của dự án (một số thư mục có thể được bổ sung trong quá trình phát triển):

```text
my-project/
├── app/
│   ├── Http/Controllers/Api/  # Xử lý API
│   ├── Models/                # Eloquent models
│   └── Services/              # Xử lý nghiệp vụ
├── config/                    # Cấu hình Laravel
├── database/
│   ├── migrations/            # Cấu trúc database
│   └── seeders/               # Dữ liệu mẫu
├── public/                    # Public assets và entry point PHP
├── resources/
│   ├── css/                   # CSS
│   ├── js/
│   │   ├── components/        # React components
│   │   ├── pages/             # Giao diện các trang
│   │   ├── services/          # Gọi API
│   │   └── app.jsx            # React entry point
│   └── views/                 # Blade templates
├── routes/
│   ├── api.php                # RESTful API routes
│   └── web.php                # Web routes
├── storage/                   # Logs, cache, files
├── tests/                     # Kiểm thử
├── .env.example               # Mẫu cấu hình môi trường
├── composer.json              # PHP dependencies
├── package.json               # JS dependencies
└── vite.config.js             # Cấu hình Vite
```

## 10. Các lỗi thường gặp

| Lỗi | Cách khắc phục |
| --- | --- |
| `php` hoặc `composer` is not recognized | Kiểm tra cài đặt và biến Path, mở lại terminal. |
| `could not find driver` | Bật `pdo_pgsql` trong đúng file php.ini. |
| `connection refused` | Kiểm tra PostgreSQL Server, host và port. Có thể mở `services.msc` để Start service PostgreSQL. |
| `password authentication failed` | Kiểm tra username/password trong `.env`. |
| `database does not exist` | Tạo database trong pgAdmin hoặc sửa `DB_DATABASE`. |
| `ERESOLVE` | Kiểm tra tương thích Vite và React Plugin, xem hướng dẫn bên dưới. |
| `EBADENGINE` | Kiểm tra phiên bản Node.js. |
| `Vite manifest not found` | Chạy `npm run dev` hoặc `npm run build`. |
| API trả về 404 | Kiểm tra URL và `php artisan route:list --path=api`. |
| API trả về 500 | Kiểm tra `storage/logs/laravel.log` (hoặc log đang được cấu hình). |
| GHN trả 503 khi tải khu vực | [Kiểm tra kết nối HTTPS từ PHP](docs/ghn.md#kiểm-tra-kết-nối). Nếu gặp `cURL error 60`, cập nhật `cacert.pem`, đặt `curl.cainfo` và `openssl.cafile` trong đúng `php.ini`, rồi khởi động lại PHP. Giữ bật xác minh TLS. |
| GHN trả 401 hoặc `SHOP_INFO_ERROR` | Với 401, kiểm tra token, mã shop và môi trường. Với `SHOP_INFO_ERROR`, cập nhật địa chỉ lấy hàng trên GHN. |
| Không chọn được payOS | Kiểm tra `GHN_ENABLED=true`, ba biến payOS, `APP_URL` và cache cấu hình. Đơn 0 đồng dùng COD. |
| Webhook trả 400 hoặc thanh toán vẫn đang chờ | Kiểm tra kênh payOS, chữ ký, JSON gốc, URL webhook và scheduler. Nếu đã chuyển tiền, [đối soát đơn hiện tại](docs/payos.md#4-luồng-xử-lý-và-đối-soát) trước khi thao tác tiếp. |
| Đặt hàng báo 419, 409 hoặc 422 | Với 419, kiểm tra cookie và CSRF. Với 409 hoặc 422, đọc lại trạng thái thanh toán, kiểm tra giỏ hàng, tồn kho, voucher và báo giá mới nhất. |
| Thay đổi `.env` không có hiệu lực | Chạy `php artisan config:clear`. |

### Xử lý lỗi ERESOLVE khi cài React Plugin

Dự án định hướng sử dụng Vite 7.x và `@vitejs/plugin-react` 5.x. React Plugin 6.x yêu cầu Vite 8 theo lỗi dependency đã gặp khi setup.

Kiểm tra phiên bản:

```powershell
npm list vite @vitejs/plugin-react
```

Nếu đang thiết lập hoặc sửa dependency của dự án dùng Vite 7, cài plugin tương thích:

```powershell
npm install -D @vitejs/plugin-react@5
```

Không dùng `--force` hoặc `--legacy-peer-deps` để bỏ qua xung đột. Nếu chỉ là thành viên mới clone repository, ưu tiên dùng `npm ci` và báo nhóm nếu file lock không đồng bộ, thay vì tự thay đổi dependency. Khi nhóm cập nhật dependency, commit cả `package.json` và `package-lock.json`.

## 11. Quy trình làm việc hằng ngày

- Đảm bảo PostgreSQL Server đang chạy; mở pgAdmin khi cần quản lý dữ liệu.
- Đồng bộ mã nguồn từ branch đang làm việc.
- Chạy `composer install` và/hoặc `npm ci` khi nhóm thay đổi các file lock.
- Chạy `php artisan migrate` khi có migration mới.
- Khởi chạy `php artisan serve` và `npm run dev` ở hai terminal. Khi dùng payOS, chạy thêm `php artisan schedule:work` ở terminal thứ ba.

Không commit `.env`, `vendor/`, `node_modules/` hoặc thông tin bảo mật. Nên commit `.env.example`, `composer.lock` và `package-lock.json` để đồng bộ môi trường giữa các thành viên.

## 12. Triển khai Supabase (giai đoạn sau)

Không cần tài khoản Supabase để chạy local. Khi triển khai, tạo project Supabase, lấy thông tin kết nối tại **Connect > Session pooler** nếu hosting cần IPv4, rồi thiết lập biến môi trường database trên server:

```ini
DB_CONNECTION=pgsql
DB_HOST=<pooler-host>
DB_PORT=5432
DB_DATABASE=postgres
DB_USERNAME=postgres.<project-ref>
DB_PASSWORD="<database-password>"
DB_SSLMODE=require
```

Thay placeholder bằng thông tin thực tế và kiểm tra `config/database.php` đọc biến `DB_SSLMODE`. Kiểm tra kết nối trước khi migrate. Migration tạo cấu trúc bảng, không tự chuyển dữ liệu local; sử dụng phương án backup/restore hoặc import phù hợp nếu cần giữ dữ liệu.

Các bước build và triển khai điển hình (thực hiện trong môi trường triển khai đã cấu hình đầy đủ):

```bash
composer install --no-dev --optimize-autoloader
npm ci
npm run build
php artisan config:clear
php artisan migrate --force
php artisan config:cache
```

Thiết lập `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` và `APP_KEY` an toàn. Kiểm tra quyền database, RLS/Data API của Supabase và xác thực/phân quyền các API Laravel trước khi công khai ứng dụng. Supabase chỉ cung cấp database; ứng dụng Laravel cần hosting hỗ trợ PHP, với document root trỏ đến `public/`. Không dùng Artisan development server hoặc Vite dev server cho production.

### 12.1. Trước khi mở đặt hàng cho khách

- Khi dùng GHN thật, đặt `GHN_SANDBOX=false`, thay token và mã shop bằng thông tin production rồi kiểm tra lại phí giao hàng.
- Với payOS, dùng `APP_URL` HTTPS, đặt `SESSION_SECURE_COOKIE=true`, xác nhận lại webhook và cấu hình cron chạy `php artisan schedule:run` mỗi phút từ thư mục dự án. Khi dùng nhiều máy chủ, dùng chung cache và session có hỗ trợ khóa.
- `StoreOtp` hiện chỉ mô phỏng OTP trên máy local. Tích hợp dịch vụ OTP thật và kiểm tra các cảnh báo từ `composer audit` trước khi triển khai công khai. Xem [hướng dẫn kiểm thử và triển khai payOS](docs/payos.md#5-kiểm-thử-và-triển-khai).

## 13. Tài liệu tham khảo

- [Laravel 12](https://laravel.com/docs/12.x)
- [React](https://react.dev/learn)
- [Bootstrap](https://getbootstrap.com/docs/5.3/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [Supabase](https://supabase.com/docs)

---

**Hoàn tất:** Khi website truy cập được, migration chạy thành công và API (nếu đã triển khai) trả về dữ liệu đúng, môi trường local đã sẵn sàng để phát triển.
