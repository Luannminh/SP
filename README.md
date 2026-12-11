# Hướng dẫn cài đặt và chạy dự án

Dự án sử dụng Laravel kết hợp React.js và Blade trong cùng một project. PostgreSQL được sử dụng để phát triển và kiểm thử trên máy local; Supabase là cơ sở dữ liệu dự kiến sử dụng khi triển khai online.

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

## 7. Khởi tạo cấu trúc database

```powershell
php artisan config:clear
php artisan db:show
php artisan migrate
```

Nếu dự án có Seeder và nhóm yêu cầu tạo dữ liệu mẫu, chạy thêm:

```powershell
php artisan db:seed
```

Lệnh `db:seed` gọi `ProductSeeder`, nạp **43 sản phẩm DT Food** (tên, mô tả, giá, tồn kho, quy cách, danh mục, URL ảnh) từ `database/seed_data/products.json` – file dữ liệu dùng chung cho cả Laravel (PostgreSQL) và dev server SQLite. Seeder tự bỏ qua nếu `san_pham` đã có dữ liệu. Ảnh sản phẩm nằm trong `public/images/` và được lưu vào bảng `hinh_anh_san_pham`.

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

Giữ cả hai terminal hoạt động và truy cập [http://127.0.0.1:8000](http://127.0.0.1:8000).

| Dịch vụ | Địa chỉ mặc định |
| --- | --- |
| Laravel / Website | http://127.0.0.1:8000 |
| Vite dev server | http://localhost:5173 |
| PostgreSQL | 127.0.0.1:5432 |

React được tích hợp vào Blade nên truy cập website qua Laravel (port 8000), không truy cập trực tiếp port Vite. Nếu terminal thông báo port khác, sử dụng địa chỉ thực tế được in ra.

### Kiểm tra API

```powershell
php artisan route:list --path=api
```

Nếu route kiểm tra `/api/health` đã được triển khai, truy cập `http://127.0.0.1:8000/api/health` hoặc gửi GET request bằng Postman. Kết quả dự kiến là JSON thông báo API đang hoạt động.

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
- Khởi chạy `php artisan serve` và `npm run dev` ở hai terminal.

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

## 13. Tài liệu tham khảo

- [Laravel 12](https://laravel.com/docs/12.x)
- [React](https://react.dev/learn)
- [Bootstrap](https://getbootstrap.com/docs/5.3/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [Supabase](https://supabase.com/docs)

---

**Hoàn tất:** Khi website truy cập được, migration chạy thành công và API (nếu đã triển khai) trả về dữ liệu đúng, môi trường local đã sẵn sàng để phát triển.
