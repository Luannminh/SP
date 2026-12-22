# Báo cáo kiểm tra bảo mật DT Webshop

**Ngày 18/12/2026 · Commit `5977d5874a54a89f278e5e43083845090066ec05` · Chỉ kiểm tra**

## A. Tổng quan

**Chưa nên đưa hệ thống lên Internet.** API ghi của mô-đun sản phẩm cũ thiếu kiểm tra quyền. Mô-đun này dùng bảng `products` riêng. Chưa có bằng chứng cho thấy nó thay đổi được giá bán hoặc kho của cửa hàng dùng `san_pham` và `bien_the_san_pham`. Ngoài ra cần xử lý các gói PHP có cảnh báo, thay OTP mô phỏng bằng phương thức xác minh thật và chặn chuyển đơn trả trước sang giao hàng khi chưa đủ tiền.

**Public mã nguồn trên GitHub có thể cân nhắc sau khi rà soát dữ liệu mẫu và quy tắc bỏ qua tệp.** Chưa tìm thấy khóa đang cấu hình trong lịch sử quét được. Có hash bcrypt trong dữ liệu mẫu đã commit, một số tệp môi trường giả định chưa được bỏ qua. Chỉ phát hành nội dung Git đã duyệt. Không đóng gói nguyên thư mục làm việc. Chưa kiểm chứng các bản sao, nhánh chưa tải, bản dựng cũ trên máy khác hoặc quyền truy cập kho từ xa.

### Kiến trúc và luồng tin cậy

| Thành phần | Kết quả khảo sát |
|---|---|
| Giao diện | Laravel phục vụ Blade và React 19.3.1 cùng origin. React Router DOM 7.18.7, Axios 1.22.0, Bootstrap 5.3.9, Vite 6.4.6. Blade tải Google Fonts. Xem `resources/views/app.blade.php:12–21`, `resources/js/services/api.js:1–12`, `package-lock.json`. |
| Máy chủ | PHP CLI 8.2.12, Laravel 12.75.0, Sanctum 4.5.0. Khách dùng phiên web. Quản trị dùng bearer token có khả năng `admin`. Không thấy lớp repository riêng. Controller gọi service, Eloquent hoặc Query Builder. |
| Lưu trữ | PostgreSQL trên loopback theo cấu hình local, session, cache và queue dùng database. SQLite trong bộ nhớ cho kiểm thử. Supabase mới xuất hiện trong hướng dẫn ở `README.md:273–297`. Không xác minh được phiên bản hay quyền PostgreSQL đang chạy. |
| Đặt hàng | React gửi khóa dòng giỏ, lựa chọn, mã ưu đãi, UUID và số tiền kỳ vọng. Backend lấy giỏ theo phiên hoặc khách, tra biến thể, tính giá và phí, khóa tồn, ghi chi tiết rồi mới tạo liên kết trả tiền. |
| Đối tác | GHN cung cấp địa giới và phí. payOS PHP SDK 2.0.1 tạo, tra cứu, hủy liên kết và kiểm chữ ký. COD do quản trị xác nhận sau giao. Chưa thấy luồng tạo vận đơn. Các biến mail, AWS, Redis hay Slack trong mẫu cấu hình chưa chứng minh dịch vụ đang hoạt động. |

### Phạm vi và giới hạn

- Đối chiếu [OWASP Top 10 phiên bản 2025](https://owasp.org/Top10/2025/) và [OWASP API Security Top 10 phiên bản 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/). Phân loại theo tác động, điều kiện thực tế và khả năng truy cập. Không dùng điểm CVSS tự đặt.
- Kiểm kê 333 tệp Git tại HEAD, gồm 30 tệp trong `app`. Rà soát theo luồng trong routes, middleware, controller, model, service, lệnh CLI, React, Blade, cấu hình, SQL, migration, tài liệu, Postman và test. Dùng Git, ripgrep, PHP lint, đọc quy tắc trong framework/SDK, Node.js để so khớp mẫu bí mật, Composer và npm để kiểm tra thành phần. Không có Semgrep hoặc Gitleaks trong PATH. Rà soát tĩnh theo quy tắc và đọc mã có thể bỏ sót luồng động.
- Không kết nối PostgreSQL hoặc khởi chạy máy chủ thật. Không gửi giao dịch, gọi API payOS/GHN, gửi OTP, thay đổi mã, cài gói, sửa lịch sử hay chạy lệnh đối soát. Chỉ tra cứu tài liệu công khai và cơ sở cảnh báo gói. Bài test dùng dữ liệu giả trong RAM. Không kiểm tra tải, cạnh tranh trên PostgreSQL, hệ điều hành máy chủ, TLS, WAF, sao lưu hay CI thực tế.
- `PASS` chỉ mô tả phạm vi có bằng chứng. “Xác nhận” có thể dựa trên mã, cấu hình hoặc test được ghi cụ thể. “Có điều kiện” nghĩa là chưa chứng minh hậu quả trên hệ thống đang chạy. Đoạn sửa dưới đây là ví dụ để duyệt, chưa áp dụng. Số dòng tính theo bản đã kiểm tra. Trong báo cáo, `Api/` viết tắt cho `app/Http/Controllers/Api/`, `Services/` cho `app/Services/`.

## B. Thống kê và cách đọc

| Mức | Số mục | Mã | Diễn giải |
|---|---:|---|---|
| CRITICAL | 0 | — | Chưa có bằng chứng đủ để xếp mức này |
| HIGH | 2 | DT-01, DT-02 | Một thiếu sót phân quyền và một nhóm dependency có advisory mức cao |
| MEDIUM | 6 | DT-03 đến DT-08 | Luồng giao hàng, TLS database, token, tài nguyên, runtime, giữ tồn |
| LOW | 3 | DT-09 đến DT-11 | Quy tắc Git, suy đoán email, lưu log |
| INFO | 3 | DT-12 đến DT-14 | Điều kiện chạy thật, khả năng kiểm thử và cấu hình triển khai |

Có **14 mục theo nguyên nhân và phạm vi khắc phục**, bao gồm cả nguy cơ và khuyến nghị. Không cộng thêm từng CVE vào bảng trên. Đặc biệt, DT-02 tổng hợp 33 bản ghi theo gói, tương ứng 32 mã CVE/GHSA phân biệt. Chưa xác nhận tất cả có đường tác động tới ứng dụng. DT-12 vẫn chặn mở bán dù thuộc INFO vì môi trường production hiện từ chối OTP mô phỏng đúng thiết kế.

## C. Chi tiết phát hiện

### DT-01 · HIGH · API ghi sản phẩm cũ thiếu phân quyền

**Xác nhận ở mã và cấu hình route đã nạp.** OWASP A01, API5, API9, CWE-862.

- **Bằng chứng** — `routes/api.php:30–38` khai báo `Route::apiResource('products', ProductController::class);` ngoài nhóm quản trị. `Api/ProductController.php:16–53` gọi `Product::create($data)`, `$product->update($data)`, `$product->delete()`. Kiểm tra bảng route cho thấy chỉ có SubstituteBindings trong middleware riêng của năm route. Không thấy policy hoặc kiểm tra quyền tại controller.
- **Điều kiện và tác động** — Khi các route này được công bố và bảng tồn tại, khách không cần vai trò quản trị để thay đổi hoặc xóa bản ghi. `app/Models/Product.php:7–14`, `database/migrations/2026_12_08_024840_create_products_table.php:14–21` và `database/sql/du_lieu_mau_webshop.sql:179–182` cho thấy đây là bảng CRUD riêng. Chưa kiểm tra ghi dữ liệu qua mạng. Không suy rộng sang danh mục bán hàng.
- **Sửa** — Thay khai báo cũ bằng hai nhóm tách quyền nếu vẫn cần đọc công khai. Nếu chỉ là bài thực hành, chỉ đăng ký trong môi trường phát triển cô lập. Kiểm kê client trước khi bỏ route.

```php
Route::apiResource('products', ProductController::class)->only(['index', 'show']);
Route::apiResource('products', ProductController::class)
    ->only(['store', 'update', 'destroy'])
    ->middleware(RequireAdministrator::class);
```

**Ảnh hưởng và kiểm tra lại** — Client ghi cần bearer hợp lệ. Test tích hợp với khách, khách đăng nhập, admin bị khóa, token thiếu quyền và admin hợp lệ. Trường hợp bị từ chối phải nhận 401/403 và không đổi dữ liệu. Kiểm tra lại danh mục chính.

### DT-02 · HIGH · Lock file PHP chứa nhiều phiên bản có cảnh báo

**Xác nhận bằng Composer, tác động từng advisory có điều kiện.** OWASP A03, API8, CWE-1395.

`composer.json:9–18,74–75` cho phép Laravel 12, Pint 1.x và đặt `"minimum-stability": "dev"` với `prefer-stable`. Phiên bản thực do `composer.lock` chốt. Kiểm tra danh sách cài tại máy khớp tên và phiên bản của 83 gói chính và 35 gói dev. Không có bằng chứng gói giả hoặc bị sửa. Mức HIGH lấy theo mức cao nhất của nguồn cảnh báo.

| Gói và dòng trong composer.lock | Bản đã khóa | Số cảnh báo | Mốc tránh các dải đã báo trên nhánh tương ứng |
|---|---|---:|---|
| guzzlehttp/guzzle 725–726 | 7.17.4 | 1 | 7.19.1 |
| laravel/framework 1142–1143 | 12.75.0 | 6 | 12.77.0 |
| laravel/pint 6837–6838, chỉ dev | 1.30.4 | 1 | 1.30.7 |
| symfony/error-handler 4077–4078 | 7.4.22 | 1 | 7.4.27 |
| symfony/http-foundation 4392–4393 | 7.4.25 | 8 | 7.4.27 |
| symfony/http-kernel 4474–4475 | 7.4.25 | 6 | 7.4.27 |
| symfony/mailer 4593–4594 | 7.4.24 | 2 | 7.4.27 |
| symfony/mime 4677–4678 | 7.4.24 | 5 | 7.4.27 |
| symfony/routing 5743–5744 | 7.4.24 | 3 | 7.4.27 |

**Điều kiện và tác động** — Ưu tiên xử lý thư viện HTTP, nhận request, validation và proxy vì ứng dụng dùng thường xuyên. Ví dụ, cảnh báo Guzzle có điều kiện riêng về máy chủ ứng dụng CLI. Chưa có bằng chứng dùng cấu hình đó trên Internet. Một số cảnh báo phụ thuộc vào HttpCache, ESI, xử lý thư hoặc session handler cụ thể. Chưa thấy cấu hình sử dụng các tính năng này trong luồng mua hàng. Pint ảnh hưởng môi trường phát triển. Xem bảng nguồn ở phụ lục.

**Sửa** — Trên nhánh đã được duyệt, giải phụ thuộc có mục tiêu, xem diff lock, giữ phiên bản tương thích và kiểm tra lại. Không sửa tay lock file. Ví dụ bước mô phỏng trước khi quyết định cập nhật như sau.

```sh
composer --no-plugins --no-scripts update laravel/framework guzzlehttp/guzzle laravel/pint symfony/error-handler symfony/http-foundation symfony/http-kernel symfony/mailer symfony/mime symfony/routing --with-all-dependencies --dry-run
composer --no-plugins --no-scripts audit --locked
```

**Ảnh hưởng và kiểm tra lại** — Xem thay đổi phụ thuộc bắc cầu, xử lý URL, lỗi, proxy và HTTP client. Chạy lại audit cả dev và `--no-dev`, test đăng nhập, checkout, chữ ký và đồng bộ trước khi phát hành. Các mốc trên là mốc theo dữ liệu audit ngày kiểm tra, cần xác minh khả năng giải phiên bản.

### DT-03 · MEDIUM · Chuyển đơn payOS sang giao hàng chưa phụ thuộc trạng thái thu tiền

**Xác nhận thiếu điều kiện trong mã. Thiệt hại phụ thuộc quy trình vận hành.** OWASP A06, API6, CWE-841.

- **Bằng chứng** — `Api/Admin/OrderController.php:14–17,40–50,66–100` tính `$next = self::NEXT[$order->trang_thai] ?? null` và kiểm tra `(self::NEXT[$order->trang_thai] ?? null) === $state`. Nhánh chuyển tiếp thông thường kiểm tra đúng thứ tự nhưng chưa buộc PAYOS đã PAID. `resources/js/pages/AdminOperations.jsx:104–113,131–139` dùng danh sách này. `Api/Admin/InvoiceController.php:84–99` đã kiểm tra thanh toán khi phát hành hóa đơn.
- **Điều kiện và tác động** — Chỉ người có quyền quản trị mới chuyển trạng thái. Nếu kho dựa vào trạng thái SHIPPING để giao hàng, thao tác nhầm có thể làm xuất hàng chưa thu tiền. Chưa thấy khách tự đặt PAID hoặc tự tạo vận đơn. Không đánh đồng giao hàng với xác nhận trả tiền.
- **Sửa** — Nếu PAYOS là trả trước, dùng cùng quy tắc cho danh sách trạng thái và khi giữ khóa đơn ở backend. Giữ nguyên COD và thao tác hủy. Ví dụ trong nhánh chuyển tiếp sau bước khóa.

```php
$requiresPayment = $order->phuong_thuc_thanh_toan === 'PAYOS'
    && in_array($state, ['SHIPPING', 'DELIVERED'], true);
abort_if($requiresPayment && $order->trang_thai_thanh_toan !== 'PAID',
    409, 'Cần xác nhận thanh toán trước khi giao.');
```

**Ảnh hưởng và kiểm tra lại** — Admin vẫn chuẩn bị hàng được. Xác nhận chính sách cho đơn có cờ đối soát. Test ma trận COD/PAYOS, chưa trả, trả thiếu, thất bại, đã trả, đã hoàn và hủy. Kiểm tra cả UI và API khi trạng thái thay đổi trong lúc mở form.

### DT-04 · MEDIUM · Cấu hình PostgreSQL bỏ qua DB_SSLMODE

**Xác nhận ở cấu hình. Chưa kiểm chứng kết nối từ xa.** OWASP A02, A04, CWE-319.

`config/database.php:85–98` đặt `'sslmode' => 'prefer'`. `README.md:273–287` dự kiến đặt `DB_SSLMODE=require`. Biến riêng này không được đọc tại đây. `DB_URL` có thể cung cấp tùy chọn khác, cần xem cấu hình hiệu lực. Theo [tài liệu PostgreSQL về kết nối](https://www.postgresql.org/docs/current/libpq-connect.html) và [xác thực máy chủ](https://www.postgresql.org/docs/current/libpq-ssl.html), prefer cho phép dự phòng kết nối không TLS, còn verify-full kiểm cả chuỗi tin cậy và tên máy.

**Điều kiện và tác động** — Database local dùng loopback. Đường truyền tới database ở máy khác có thể thiếu bảo vệ dữ liệu nếu giữ mặc định và máy chủ cho phép. Chưa có bằng chứng dữ liệu đã truyền rõ. Tên tài khoản local trùng tên quản trị mặc định, chưa biết quyền thực tế.

**Sửa** — Dùng CA do nhà cung cấp hướng dẫn, tài khoản ứng dụng ít quyền và tách tài khoản migration. Driver Laravel hỗ trợ các tùy chọn tại `vendor/laravel/framework/src/Illuminate/Database/Connectors/PostgresConnector.php:106`.

```php
'sslmode' => env('DB_SSLMODE', 'verify-full'),
'sslrootcert' => env('DB_SSLROOTCERT'),
```

**Ảnh hưởng và kiểm tra lại** — Máy local chưa có CA cần cấu hình riêng. Kiểm tra cả sau cache config, dùng staging xác nhận từ chối sai CA hoặc tên máy và kiểm tra TLS, quyền hiệu lực, firewall. Không dùng tài khoản chủ sở hữu schema cho request web.

### DT-05 · MEDIUM · Token quản trị đọc được từ JavaScript trong tab

**Xác nhận nơi lưu. Chưa xác nhận XSS hay mất token.** OWASP A07, API2, CWE-922.

`resources/js/pages/Admin.jsx:46,253–278,287–295` dùng `sessionStorage.setItem(tokenKey, session.token)`. `Api/Admin/AuthenticationController.php:35–43,51–55` cấp bearer 8 giờ, xóa token hiện tại khi logout. Nếu JavaScript không tin cậy chạy cùng origin trong tab, token có thể bị đọc và dùng lại cho tới khi hết hạn hoặc bị thu hồi. Đóng tab không gọi thu hồi phía máy chủ.

**Sửa** — Phương án nhỏ nhất là giữ token trong bộ nhớ nếu chấp nhận đăng nhập lại khi tải lại trang. Xóa cả bước đọc và ghi sessionStorage. Nếu bắt buộc duy trì phiên qua reload, cân nhắc session HttpOnly với CSRF và điều chỉnh guard sau khi có test. Không chuyển bearer thẳng sang cookie mà giữ nguyên xác thực hiện tại.

```jsx
const [token, setToken] = useState(null);
// Sau đăng nhập thành công
setToken(session.token);
```

**Ảnh hưởng và kiểm tra lại** — Xác minh hành vi reload với quản trị viên, đăng xuất nhiều tab, token cũ, hết hạn, thu hồi khi khóa tài khoản và khi mở lại. Kiểm tra storage và log không chứa bearer. Áp dụng CSP theo DT-14.

### DT-06 · MEDIUM · Truy vấn danh mục và giỏ hàng thiếu giới hạn tài nguyên

**Xác nhận phạm vi truy vấn và middleware. Tải thực tế chưa đo.** OWASP API4, API6, CWE-770.

`Api/ProductCatalogController.php:13–58` tổng hợp biến thể, số đã bán rồi gọi `->get()`. `Api/ProductController.php:11–13` dùng `Product::all()`. `routes/api.php:30–33`, `routes/web.php:30–31` không có throttle riêng cho danh mục hay giỏ. `Api/ShoppingController.php:20–41` áp `between:1,9999` cho từng đầu vào, sau đó cộng số đã có và chỉ kiểm tra tồn. `Services/StoreCart.php:44–56,91–116` đọc toàn giỏ. Giới hạn 100 ở checkout áp cho dòng được chọn. Chưa rõ 9.999 có phải trần nghiệp vụ cho cả dòng hay không.

**Điều kiện và tác động** — Danh mục lớn, giỏ nhiều dòng hoặc lưu lượng cao làm tăng truy vấn, bộ nhớ, kích thước session và thời gian giữ khóa. Chưa thấy cấu hình giới hạn tại proxy. Chưa có bằng chứng mua vượt tồn.

**Sửa** — Thêm giới hạn theo lưu lượng đã đo, cân nhắc cache riêng danh mục công khai hoặc phân trang đồng bộ với React. Nếu 9.999 là trần cộng dồn, kiểm tra sau phép cộng trong transaction. Đặt trần số dòng hợp lý cho cả khách và người dùng. Ví dụ thay khai báo đọc hiện tại và thêm kiểm tra sau khi cộng.

```php
Route::get('/san-pham', [ProductCatalogController::class, 'index'])
    ->middleware('throttle:60,1,catalog-');
if ($data['quantity'] > 9999) {
    throw \Illuminate\Validation\ValidationException::withMessages(
        ['quantity' => 'Số lượng vượt giới hạn của một dòng.']
    );
}
```

**Ảnh hưởng và kiểm tra lại** — Ngưỡng minh họa có thể ảnh hưởng người chung IP. Test 429, Retry-After, thêm dồn, gộp giỏ đăng nhập, xóa và biên tồn. `resources/js/services/products.js:3–6` đang trả thẳng dữ liệu, nên thay định dạng phân trang cần cập nhật nơi sử dụng. Không cache chung dữ liệu tài khoản.

### DT-07 · MEDIUM · PHP CLI local ở bản vá cũ

**Xác nhận trên máy kiểm tra. Runtime production chưa biết.** OWASP A03, CWE-1104 nếu tiếp tục vận hành sau hạn hỗ trợ.

`composer.json:9–10` khai báo `"php": "^8.2"`, cho phép bản CLI 8.2.12 vừa kiểm tra. Đây là ràng buộc tương thích, không khóa bản vá. [PHP ghi nhận bản 8.2.37](https://www.php.net/ChangeLog-8.php#8.2.37) và [lịch hỗ trợ PHP](https://www.php.net/supported-versions.php) cho biết hỗ trợ bảo mật 8.2 kết thúc ngày 31/12/2026. Nếu dùng cùng binary cho web hoặc worker, các bản sửa sau 8.2.12 có thể chưa hiện diện. Chưa gán CVE cụ thể cho máy chủ.

**Sửa** — Ưu tiên bản vá hiện hành của nhánh còn hỗ trợ, thử PHP 8.4 với extension tương ứng. [Laravel 12](https://laravel.com/docs/12.x/releases) hỗ trợ PHP 8.2–8.5 và có lịch vá bảo mật đến 24/02/2027. Ví dụ kiểm tra trong CI sau khi chọn runtime.

```sh
php -v
composer check-platform-reqs
```

**Ảnh hưởng và kiểm tra lại** — Kiểm tra riêng CLI, FPM/Apache, worker, scheduler, OpenSSL, PDO PostgreSQL, các thay đổi kiểu dữ liệu và toàn bộ regression test. CLI hiện báo nạp OpenSSL hai lần. Đây là vấn đề cấu hình, chưa chứng minh giảm an toàn TLS.

### DT-08 · MEDIUM · Đơn chưa trả có thể giữ tồn và lượt voucher kéo dài

**Hành vi giữ đơn được tài liệu xác nhận. Rủi ro phụ thuộc vận hành.** OWASP API6, CWE-799.

`Api/CheckoutController.php:159–165,197–220,271–297` giữ tồn và dùng voucher khi đặt. `Services/PaymentService.php:28–32` đặt `now()->addMinutes(15)` cho lần thanh toán. `Services/PaymentLedger.php:89–105` có `$state = 'EXPIRED'` cho lần thanh toán. `Api/Admin/OrderController.php:87–95,121–137` trả kho và voucher khi hủy đơn. `docs/payos.md:113` chủ đích giữ đơn để thử lại. Lịch ở `routes/console.php:11` chỉ đồng bộ thanh toán.

**Điều kiện và tác động** — Khi nhiều đơn bỏ dở chưa được quản trị xử lý, tồn có thể bị giữ, khách khác hết hàng hoặc hết lượt ưu đãi. Chưa thấy hạn giữ đơn trong mã. Chưa kiểm tra quy trình thủ công ngoài repo. Giới hạn OTP, giỏ và đặt đơn giảm nguy cơ.

**Sửa** — Giữ khả năng thử lại. Trước mắt lập danh sách đơn cần rà soát theo thời hạn do cửa hàng duyệt. Ví dụ truy vấn chỉ đọc cho quản trị, với `$cutoff` là thời điểm đã chọn.

```php
$pending = DB::table('don_hang')->where('phuong_thuc_thanh_toan', 'PAYOS')
    ->where('trang_thai', 'PENDING')
    ->whereIn('trang_thai_thanh_toan', ['UNPAID', 'FAILED'])
    ->where('ngay_tao', '<', $cutoff)->orderBy('id')->paginate(25);
```

**Ảnh hưởng và kiểm tra lại** — Có thêm việc đối soát. Trước khi hủy, kiểm tra liên kết đang mở, khoản nhận một phần, cờ đối soát và trạng thái mới nhất dưới khóa. Không tự động hủy theo tuổi liên kết. Test thanh toán muộn, retry, hủy trùng và hoàn tồn/voucher đúng một lần.

### DT-09 · LOW · Quy tắc bỏ qua tệp môi trường chưa bao phủ biến thể

**Xác nhận bằng Git, chưa thấy lộ khóa thật.** OWASP A02, CWE-538.

`.gitignore:9–11` liệt kê `.env`, `.env.backup`, `.env.production`. Kết quả `git check-ignore` không khớp `.env.local`, `.env.staging`, `.env.testing`. Nếu tạo các tệp này rồi thêm hàng loạt, có nguy cơ commit cấu hình. `.env.example:3,65–73` không chứa giá trị bí mật tương ứng.

**Sửa** — Chỉ cho phép tệp mẫu đã được rà soát, bổ sung kiểm tra secret trước khi merge.

```gitignore
.env
.env.*
!.env.example
```

**Ảnh hưởng và kiểm tra lại** — Các mẫu khác cần ngoại lệ riêng nếu có. Kiểm tra lại bằng `git check-ignore -v` và `git ls-files`. Quy tắc mới không loại nội dung đã theo dõi khỏi Git. Nếu xác nhận khóa từng công khai, thu hồi và cấp lại tại nhà cung cấp, thay trong môi trường, kiểm tra log sử dụng và phiên liên quan trước khi cân nhắc xử lý lịch sử.

### DT-10 · LOW · Phản hồi cập nhật hồ sơ có thể tiết lộ email đã đăng ký

**Xác nhận quy tắc, suy luận có điều kiện.** OWASP API2, CWE-204.

`Api/CustomerController.php:95–104` sử dụng `Rule::unique('khach_hang')->ignore($customer->id)`. `routes/web.php:35–36` có khóa phiên nhưng không giới hạn tần suất riêng. Khách đã đăng nhập có thể nhận lỗi validation riêng cho email trùng. Giá trị hợp lệ có thể thay đổi chính hồ sơ của họ. Chưa kiểm chứng phản hồi trên dữ liệu thật. Đăng nhập quản trị dùng thông báo lỗi chung.

**Sửa** — Giữ ràng buộc duy nhất, hạn chế tần suất cập nhật và không nêu chủ sở hữu email. Nếu tính riêng tư email là yêu cầu cao, chỉ thông báo kết quả liên kết sau khi xác minh email. Đổi câu chữ đơn thuần vẫn để lại chênh lệch giữa thành công và lỗi.

```php
Route::patch('tai-khoan', [CustomerController::class, 'updateProfile'])
    ->middleware('throttle:6,1,shop-profile-')->block();
```

**Ảnh hưởng và kiểm tra lại** — Người dùng chỉnh nhiều lần có thể phải đợi. Kiểm tra hai tài khoản giả, email hiện tại, email của tài khoản khác, email mới, giới hạn 429 và việc không trả thông tin người khác.

### DT-11 · LOW · Log local chứa chi tiết kỹ thuật và dùng kênh tệp đơn

**Xác nhận tại máy local. Chưa thấy log bị công khai.** OWASP A09, CWE-532.

`config/logging.php:55–72` có `'channels' => explode(',', env('LOG_STACK', 'single'))`. `.env:18–21` chọn single, mức debug. Tại thời điểm đọc, `storage/logs/laravel.log:2,141` có dấu vết stack và SQLSTATE. Phép đếm thấy 32 dòng khớp stack trace và 21 dòng khớp SQLSTATE, có thể trùng trong cùng sự kiện. Không trích nội dung log. Tệp bị Git bỏ qua. Nếu log bị chia sẻ hoặc không có xoay vòng ngoài ứng dụng, có thể lộ cấu trúc nội bộ hoặc tăng dung lượng ổ đĩa.

**Sửa** — Chọn thời gian lưu theo vận hành, giới hạn người đọc, lọc dữ liệu nhạy cảm và cảnh báo lỗi đối soát. Ví dụ cấu hình production khi chưa có hệ thống xoay vòng riêng.

```dotenv
LOG_CHANNEL=stack
LOG_STACK=daily
LOG_LEVEL=notice
LOG_DAILY_DAYS=14
```

**Ảnh hưởng và kiểm tra lại** — Ít ngữ cảnh debug hơn. Xác nhận log giả lập giữ mã sự kiện, không có token, OTP, nội dung thanh toán, dữ liệu cá nhân hay SQL bindings nhạy cảm. Kiểm tra cảnh báo, phân quyền và dọn log.

### DT-12 · INFO · OTP hiện chỉ phục vụ local, còn cấu hình dịch vụ có thể gọi môi trường thật

**Xác nhận thiết kế và cấu hình local. Điều kiện chặn mở bán.** OWASP A02, A07, API2.

`Services/StoreOtp.php:10–26,29–59` trả `'demo_code' => $code` chỉ khi `app()->environment('local')` và IP là loopback. React hiển thị ở `resources/js/pages/CustomerPages.jsx:54`, `resources/js/pages/ShoppingPages.jsx:335`. Ngoài local, cả phát và xác minh đều từ chối 503. `Api/CustomerController.php:19–45` và `Api/CheckoutController.php:70–79,155–157` phụ thuộc chức năng này. Cấu hình local có debug, GHN bật và sandbox tắt, các biến payOS có giá trị. `Services/PayOSGateway.php:23–39` dùng host thật. Không kiểm tra hiệu lực khóa.

**Điều kiện và tác động** — Production đúng cấu hình sẽ không cho đăng nhập mới bằng OTP hoặc đặt đơn khách vãng lai. Nếu công khai dev qua proxy chạy trên cùng máy, IP mà Laravel nhận có thể là loopback. Không có bằng chứng đang mở tunnel. Làm việc local cũng có thể phát sinh yêu cầu thật nếu không mock.

**Sửa** — Giữ nguyên giới hạn demo. Khi có nhà cung cấp, chỉ trả thời gian hết hạn sau khi gửi thành công, thêm hạn mức theo số điện thoại đã băm, IP và mục đích. Dùng khóa riêng từng môi trường. Ví dụ hợp đồng phản hồi cho nhánh thật.

```php
// Sau khi gửi OTP thành công qua kênh riêng
return ['expires_in' => 300];
```

**Ảnh hưởng và kiểm tra lại** — Cần phê duyệt chi phí gửi và luồng khôi phục khi lỗi. Test bằng fake provider với mã sai, hết hạn, khác mục đích, giới hạn thử, đăng nhập thành công rồi dùng lại, cả khi qua proxy. Đảm bảo mọi phản hồi ngoài local không có demo_code. Không chỉ xóa mã khỏi giao diện.

### DT-13 · INFO · Xung đột Git trong test làm gián đoạn kiểm tra hồi quy

**Xác nhận bằng PHP lint. Không tính là lỗi bảo mật của ứng dụng.** OWASP A03, A08.

`tests/Feature/VoucherTest.php:253–258,279–288` còn `<<<<<<< HEAD`, `=======`, `>>>>>>>` và các khai báo test khác nhau. PHP dừng ở dòng 253. `phpunit.xml:20–33` để cấu hình SQLite trong chú thích. Không nên dựa vào cấu hình database mặc định khi chạy test mới.

**Sửa** — Hợp nhất thủ công để giữ cả ca thay đổi phí và hai bộ tham số PAYOS, sau đó ép cấu hình test trong CI. Ví dụ bên trong phần php của PHPUnit.

```xml
<env name="DB_CONNECTION" value="sqlite" force="true"/>
<env name="DB_DATABASE" value=":memory:" force="true"/>
```

**Ảnh hưởng và kiểm tra lại** — Không đổi nghiệp vụ. Xác nhận `php -l` sạch, test được khám phá đủ, toàn bộ suite chạy với mock và không gọi mạng. SQLite không chứng minh khóa PostgreSQL. Cần bài tích hợp PostgreSQL riêng trên dữ liệu dùng một lần.

### DT-14 · INFO · Chưa xác minh kiểm soát tại máy chủ và trình duyệt

**Xác nhận cấu hình repo, chưa đo header production.** OWASP A02, API8.

`bootstrap/app.php:17–19` chưa bổ sung middleware header. `public/.htaccess:1–23` chủ yếu rewrite. `config/session.php:50,172,185,202` dùng `'secure' => env('SESSION_SECURE_COOKIE')`, HttpOnly mặc định true và SameSite lax. Local dùng HTTP, không đặt Secure tường minh, không mã hóa payload session tại tầng Laravel. Chưa biết mã hóa ổ đĩa, proxy hoặc CDN. Dùng lại cấu hình dev có thể làm lộ lỗi hay dữ liệu phiên.

**Sửa** — Chỉ phục vụ thư mục public, loại public/hot và công cụ phát triển, cấu hình proxy tin cậy đúng phạm vi. Theo [hướng dẫn triển khai Laravel](https://laravel.com/docs/12.x/deployment), tắt debug trên production. Ví dụ tối thiểu, bổ sung APP_URL HTTPS chính xác ở môi trường đích.

```dotenv
APP_ENV=production
APP_DEBUG=false
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax
```

```nginx
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy-Report-Only "default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:" always;
```

**Ảnh hưởng và kiểm tra lại** — Ví dụ Nginx chỉ áp dụng nếu dùng Nginx. Chế độ Report-Only chưa chặn nội dung. Xem vi phạm trong trình duyệt, kiểm tra style React, ảnh, font, chuyển hướng payOS, rồi thực thi CSP và cấu hình HSTS sau khi HTTPS ổn định. Kiểm tra cookie thực, redirect HTTP, lỗi 4xx/5xx, cache riêng, giới hạn body và timeout. Cân nhắc mã hóa session nếu cần, lập kế hoạch cho phiên cũ.

## D. Kế hoạch khắc phục

| Ưu tiên | Việc cần làm | Điều kiện hoàn tất |
|---|---|---|
| **P0 · Ngay** | DT-01. Nếu đang mở API, giới hạn quyền ghi ngay. Không mở dev, debug hoặc OTP demo ra mạng. Nếu phát hiện credential thật đã chia sẻ thì thu hồi, thay khóa và điều tra truy cập. | Chỉ admin hợp lệ ghi được. Môi trường dev được cô lập. Hiện chưa có bằng chứng cần xoay khóa khẩn cấp vì Git. |
| **P1 · Trước khi public GitHub** | DT-09. Xác nhận hash và dữ liệu mock chỉ để thử, xem danh sách staged, nhánh định công bố và tài nguyên Postman. Sửa DT-13 để người dùng kho chạy được test. | Không phát hành tệp môi trường, log, backup, khóa hoặc dữ liệu thật. CI kiểm tra được test và audit. |
| **P1 · Trước khi deploy** | DT-02, 03, 04 nếu DB từ xa, 07, 12, 13, 14. Bổ sung giới hạn cơ bản DT-06. Xác minh schema gốc, quyền DB, HTTPS, lịch đối soát, giám sát và phục hồi. | Audit lại và xử lý cảnh báo áp dụng. OTP thật hoạt động qua kênh riêng. PAYOS chưa thu không được giao. Kiểm thử staging đạt. |
| **P2 · Hoàn thiện** | DT-05, 06, 08, 10, 11. Quyết định vòng đời phiên admin, trần giỏ, hạn giữ đơn, bảo vệ email, log và cảnh báo. | Test biên, hồi quy, phân quyền và kiểm tra vận hành có kết quả lưu lại. |
| **P3 · Dài hạn** | Theo dõi vòng đời Laravel/PHP/Node, kiểm kê route, duyệt thay đổi dependency, diễn tập restore và xử lý sự cố. | Có lịch rà soát, người phụ trách, biên bản khôi phục và bằng chứng đối soát định kỳ. |

## E. Checklist bảo mật

**PASS** có kiểm soát trong phạm vi nêu. **FAIL** có thiếu sót cụ thể. **WARNING** là điều kiện cần làm rõ hoặc gia cố. **NOT TESTED** chưa có phép kiểm chứng tương ứng. **NOT APPLICABLE** không thuộc chức năng hiện có.

### E1. Xác thực, phiên và quyền truy cập

| Hạng mục | Trạng thái | Căn cứ |
|---|---|---|
| Tạo admin, hash, ẩn mật khẩu | PASS | `app/Console/Commands/CreateAdministrator.php:20–57` nhận mật khẩu ẩn, tối thiểu 12 ký tự, tối đa 72 byte, Hash::make. Mặc định bcrypt, local 12 rounds. `app/Models/Administrator.php:20–29` ẩn hash và kiểm tra active/ADMIN. |
| Login admin, dò username | PASS | `Api/Admin/AuthenticationController.php:16–36` kiểm tra đầu vào, password_verify, Timebox 250 ms, cùng lỗi 401. Chưa đo kênh thời gian. |
| Brute force, credential stuffing | WARNING | `routes/api.php:36` 5 lần/phút, `routes/web.php:32–33,42` cấp OTP 5/phút và login 12/phút. Throttle mặc định dựa trên user hoặc domain/IP. Chưa thấy hạn mức bền vững theo tài khoản qua nhiều IP. |
| Đăng ký và đăng nhập khách | WARNING | `Api/CustomerController.php:26–70` chỉ phân nhánh tạo mới sau kiểm OTP, khóa bản ghi, kiểm active, gộp giỏ, đổi ID phiên. DT-12. |
| OTP và thu hồi | PASS | `Services/StoreOtp.php:14–50` random_int, HMAC gắn mục đích và điện thoại, 300 giây, chờ 30 giây, tối đa 5 lần sai. Controller xóa challenge sau thành công. Chỉ đánh giá cơ chế mô phỏng. |
| Đăng xuất, quản lý token | PASS | `Api/CustomerController.php:73–78` xóa store và regenerate(true). Admin xóa token hiện tại. Sanctum lưu SHA-256 tại `vendor/laravel/sanctum/src/HasApiTokens.php:66–68`, kiểm hạn ở `vendor/laravel/sanctum/src/Guard.php:129`. Không thu hồi tất cả thiết bị khi logout một tab. |
| JWT, refresh token, luồng quên mật khẩu | NOT APPLICABLE | Không thấy endpoint tương ứng. Bảng reset và cấu hình auth mẫu không tạo thành quy trình reset. Khách dùng OTP. |
| Token trong trình duyệt và cookie | WARNING | DT-05, DT-14. Session database local 120 phút, HttpOnly, SameSite lax, Secure chưa được ép. Token admin là bearer riêng. |
| Bảo vệ API admin khi truy cập trực tiếp | PASS | `routes/api.php:35–84`, `app/Http/Middleware/RequireAdministrator.php:15–29`. 28 route sau login yêu cầu đúng model, active, ADMIN, personal access token và khả năng admin. Việc hiển thị trang React không quyết định quyền. |
| Ghi bảng CRUD phụ | FAIL | DT-01. |
| Tự sửa role, mass assignment, BOPLA | PASS | Hồ sơ chỉ nhận tên và email tại `Api/CustomerController.php:95–104`. Vai trò admin gán tại CLI. `Api/Admin/CatalogResource.php:33–103` dùng danh sách trường và chặn sửa tồn trực tiếp. Chưa thấy handler công khai chuyển role. |
| Quyền sở hữu giỏ, địa chỉ, đơn, payment | PASS | `Services/StoreCart.php:13–56` gắn đơn với khách hoặc cờ phiên khách vãng lai. `Services/DeliveryAddress.php:58–81` lọc cả chủ và ID. `Api/CheckoutController.php:226–267` lọc theo chủ, `Api/PaymentController.php:58–63` tái dùng kiểm tra. Test payment che đơn khác chủ. |
| Dò email | WARNING | DT-10. |
| Toàn bộ ma trận hai tài khoản qua trình duyệt | NOT TESTED | Chưa thử mọi phương thức cập nhật/xóa địa chỉ, giỏ, quyền hết hạn và mọi API quản trị với phiên thật. |

### E2. API, frontend và backend

| Hạng mục | Trạng thái | Căn cứ |
|---|---|---|
| SQL injection, SQL thô | PASS | Rà soát tĩnh. `Api/Admin/CatalogController.php:151–166` dùng placeholder cho CTE, tên bảng từ enum. `Services/StoreCart.php:134–145` truyền bindings của subquery. Các biểu thức tổng hợp danh mục, kho dùng SQL cố định. Chưa thấy nối trực tiếp đầu vào vào SQL thực thi. |
| XSS, DOM, output encoding | PASS | Chưa thấy dangerouslySetInnerHTML, innerHTML, eval, HTML thô chứa dữ liệu người dùng trong React. Review trả số sao, nội dung và ngày tại `Api/ProductCatalogController.php:136–148`. JSX hiển thị văn bản. Chưa thử trình duyệt thực. |
| Nguồn ảnh và điều hướng | WARNING | `Api/Admin/CatalogResource.php:42–45` cho ảnh từ HTTP/HTTPS và đường dẫn nội bộ. Trình duyệt tải ảnh bên ngoài có thể tiết lộ IP, có nguy cơ mixed content. Ưu tiên HTTPS và host ảnh được duyệt. URL trả tiền được kiểm tra ở `Services/PaymentService.php:169–183`. |
| CSRF và CORS | PASS | 20 route cửa hàng có ValidateCsrfToken trong pipeline đã nạp, API admin dùng bearer, webhook kiểm chữ ký. `config/cors.php:4–11` giới hạn origin theo APP_URL, không bật credentials liên origin. PHPUnit có thể bỏ qua CSRF, cần xác minh cookie/XSRF thực tế. |
| SSRF, chuyển hướng HTTP máy chủ | PASS | GHN và payOS có host HTTPS cố định, timeout kết nối 3 giây, tổng 8 giây, tắt theo chuyển hướng. Chưa thấy fetch URL ảnh do người dùng nhập trên backend. |
| Command injection và path traversal | PASS | Chưa thấy lấy input chuyển thành lệnh hệ điều hành hoặc đường dẫn file tùy ý trong mã ứng dụng. Preview dùng SHA-256 tại `Api/ProductCatalogController.php:167–176`. |
| Upload file | NOT APPLICABLE | Quản lý ảnh qua URL. Không thấy controller nhận upload. Quyền thư mục storage trên máy chủ chưa kiểm tra. |
| Validation, giới hạn body, chi phí | WARNING | Webhook JSON tối đa 65.536 byte, depth 16 tại `Api/PaymentController.php:38–45`. Laravel có ValidatePostSize. PHP CLI post_max_size 40M, chưa biết giới hạn ingress. DT-06. |
| API response, thông tin nhạy cảm | WARNING | Admin login trả profile cho phép và no-store. `routes/api.php:17–19` trả thẳng model xác thực tại /user. Hash bị ẩn, nên ưu tiên projection rõ để tránh trả thêm trường khi model thay đổi. Phản hồi hồ sơ chứa PII theo chủ sở hữu. |
| Exception, debug, health, route phát triển | WARNING | `bootstrap/app.php:15–33` dùng JSON chung cho một số lỗi payment và đặt hàng. Phạm vi khác phụ thuộc debug. /up và /api/health phục vụ trạng thái. Local có public/hot bị bỏ qua bởi Git. DT-01, 11, 14. |
| Cache lẫn người dùng | WARNING | `Services/GhnShipping.php:20–38` chỉ cache khu vực theo môi trường và tỉnh trong 24 giờ. OTP, tạo đơn, payment và login admin có no-store. Chưa kiểm tra CDN cho hồ sơ, giỏ, đơn. Nên bỏ cache chia sẻ trên toàn bộ dữ liệu riêng. |
| Secret bundle, Console, source map | PASS | Chỉ thấy VITE_APP_NAME trong env. Không thấy console log chứa khóa trong mã app. Kiểm tra 3 JS, 3 CSS, manifest build local, không có .map hay chỉ dẫn sourceMappingURL trong JS, không khớp bí mật local. Không build lại. `vite.config.js:5–16` không bật sourcemap. |
| Dữ liệu trình duyệt | WARNING | DT-05. `resources/js/pages/ShoppingPages.jsx:134–141,247–265` lưu request ID trong sessionStorage. Không thấy localStorage chứa PII hoặc lưu OTP lâu dài. |
| CSP, HSTS, HTTPS, chính sách cache thực tế | NOT TESTED | DT-14. Cần xem cả header từ proxy và phản hồi lỗi. |

### E3. Database, giỏ, giá, tồn và chứng từ

| Hạng mục | Trạng thái | Căn cứ |
|---|---|---|
| Kết nối PostgreSQL | FAIL | DT-04. Biến được hướng dẫn không đi vào trường sslmode hiện tại. |
| Quyền DB, truy cập ngoài, backup và khôi phục | NOT TESTED | Chưa xem GRANT, RLS, pg_hba, firewall, mã hóa ổ đĩa và bản sao, lịch backup, restore hoặc quyền Supabase. |
| FK, UNIQUE, CHECK thanh toán | PASS | `database/migrations/2026_12_17_130000_create_payments.php:20–53` có FK restrict, mã thanh toán, link và mã giao dịch duy nhất, unique index có điều kiện, CHECK tiền trên PostgreSQL. `database/migrations/2026_12_17_150000_add_shipping_vouchers.php:16–22` thêm FK voucher vận chuyển. Chưa xác nhận đã áp lên DB đích. |
| Schema gốc, tổng sinh tự động và chống trùng | NOT TESTED | `docs/payos.md:11,112` nói schema gốc ngoài repo. Cần xác minh unique mã đơn, điện thoại, một giỏ/khách, tổ hợp giỏ–biến thể–đơn vị, hóa đơn/đơn, CHECK giá và tồn, FK, công thức tổng và quyền thay đổi. Fixture SQLite tại `tests/Feature/VoucherTest.php:43–63` chỉ minh họa. |
| PII trong DB | WARNING | `Api/CheckoutController.php:176–195` lưu tên, điện thoại, email, địa chỉ cho xử lý đơn. Chưa thấy mã hóa từng trường. Áp dụng quyền tối thiểu và thời hạn lưu theo nhu cầu. Không suy ra ổ đĩa không mã hóa. |
| Số lượng, lựa chọn, tổng tiền | PASS | `Api/ShoppingController.php:20–39` từ chối âm, 0, số lẻ và vượt trần từng yêu cầu. `Api/CheckoutController.php:159–168,300–343` chọn từ giỏ, distinct, đối chiếu tổng backend. Xem DT-06 về cộng dồn. |
| Giá cố định và giảm giá | PASS | `Services/StoreCart.php:59–87` lấy giá theo biến thể và đơn vị, làm tròn đồng. `Api/CheckoutController.php:197–208` lưu đơn giá và quy đổi. `Services/VoucherService.php:29–106` tách phạm vi, giới hạn tiền, hạn dùng và khóa khi tiêu thụ. |
| Đơn trùng và rollback | PASS | `Api/CheckoutController.php:82–127,146–167` HMAC theo khách/phiên và UUID, đọc lại khi gửi trùng. Test cô lập xác nhận gửi lại cùng ID một đơn. Không đảm bảo đúng một lần với UUID mới, mất phiên hoặc thiếu ràng buộc DB. |
| Kho, transaction, tranh chấp | WARNING | `Services/StoreCart.php:139–145`, `Api/CheckoutController.php:197–223,271–297` gom biến thể theo hệ số, khóa và kiểm lô còn hạn, ghi sổ cùng transaction. `Api/Admin/InventoryController.php:45–89,102–106` khóa biến thể/lô. Chưa chạy đồng thời nhiều kết nối PostgreSQL. DT-08. |
| Trạng thái đơn, COD và hóa đơn | WARNING | DT-03. `Api/Admin/OrderController.php:105–116,147–156` chỉ ghi nhận COD cho đơn đã giao và chưa trả. `Api/Admin/InvoiceController.php:41–63,73–99` tạo từ đơn, khóa, sửa bản nháp và kiểm tra đã giao/đã trả trước phát hành. |

### E4. payOS và GHN

| Hạng mục | Trạng thái | Căn cứ |
|---|---|---|
| Quản lý khóa và tạo thanh toán | PASS | `config/services.php:17–29`, `Services/PayOSGateway.php:12–53`. Client ID, API key, checksum key chỉ dùng backend. Mã ngẫu nhiên, tiền lấy từ đơn, URL từ cấu hình, HTTPS bắt buộc khi production. |
| Chữ ký webhook và phản hồi API | PASS | `Api/PaymentController.php:38–55` giải mã body gốc, gọi verify trước xử lý, kiểm cả code trong data đã ký. `vendor/payos/payos/src/Resources/Webhooks/Webhooks.php:71–95` dùng hash_equals, `vendor/payos/payos/src/Crypto/CryptoProvider.php:9–32,42–69,143` sắp khóa và HMAC-SHA256. Đối chiếu [chữ ký payment-requests](https://payos.vn/docs/tich-hop-webhook/kiem-tra-du-lieu-voi-signature/) và [API payOS](https://payos.vn/docs/api/). Test từ chối chữ ký lỗi. |
| Mã giao dịch, liên kết, tiền, thời gian | PASS | `Services/PaymentService.php:169–204`, `Services/PaymentLedger.php:14–84,109–127` đối chiếu mã, link, VND, tổng, thời điểm, đơn đang mở. Nếu webhook tới trước phản hồi tạo link thì xác minh với API merchant. Tiền thừa, muộn và lệch đưa vào đối soát. |
| Replay, idempotency và race | PASS | Khóa đơn trước lần thanh toán, mã giao dịch unique, insertOrIgnore và so sánh bản ghi cũ. Chỉ chuyển PAID khi tổng giao dịch chính xác, không cộng lặp amountPaid. Test mock gồm callback xen kẽ, chưa đo race PostgreSQL. |
| Return URL, hủy, lỗi, thử lại | PASS | `resources/js/pages/PaymentPage.jsx:15–41,54–71` đọc trạng thái backend, `Services/PaymentService.php:46–165` kiểm lần mới nhất và đồng bộ trước retry/cancel. Redirect không ghi PAID. |
| Webhook bỏ lỡ và đối soát | WARNING | `routes/console.php:11`, `app/Console/Commands/SyncPayments.php:15–36` mỗi phút, chống chồng lịch, tối đa 50 dòng, quét PENDING và các lần gần đây trong 1 ngày đã qua 15 phút. Chưa xác minh scheduler, hàng đợi đối soát lâu ngày hoặc cảnh báo lỗi. |
| GHN token, Shop ID, địa chỉ và phí | PASS | `Services/GhnShipping.php:41–107` kiểm tỉnh/phường, token/Shop ID trên server, phản hồi thành công và phí nguyên không âm. `Api/CheckoutController.php:135–166` báo lại phí trước transaction, kiểm lại cân nặng và tổng trong khóa. Miễn phí theo tiền hàng trước giảm từ 1 triệu. Tắt GHN thì dùng biểu phí backend. |
| Khối lượng, kích thước | WARNING | Gram × hệ số × số lượng, chặn thiếu cân nếu không có dự phòng. `docs/ghn.md:21–34` mô tả một kiện chưa tính kích thước. Cột kích thước trong `database/sql/bo_sung_quy_cach_van_chuyen.sql:12–14` chưa truyền khi báo phí. Xác minh biểu phí kiện cồng kềnh, không kết luận khách sửa được phí. |
| Hạn mức gọi dịch vụ, timeout, lỗi | PASS | `routes/web.php:39–48` khu vực 60/phút, báo giá chung voucher 30, đặt đơn 15, trạng thái payment 30, thao tác 6. Webhook 180/phút ở `routes/api.php:28`. Lỗi GHN trả thông báo đã chọn, không chuyển phí không hợp lệ về 0. Chưa xác minh quota tổng. |
| Tạo vận đơn | NOT APPLICABLE | Không có nghiệp vụ tạo vận đơn trong phạm vi hiện tại. |

### E5. Git, dependency và triển khai

| Hạng mục | Trạng thái | Căn cứ |
|---|---|---|
| Tệp môi trường, lịch sử và secret | WARNING | DT-09. Kho không shallow, 75 commit theo tất cả ref local. Duyệt tên tệp, thông điệp commit và 343 blob sau lọc phần lớn ảnh, bỏ nội dung nhị phân khi xét mẫu. Chỉ thấy .env.example trong nhóm tệp môi trường được track. |
| SQL, dữ liệu mẫu, README và Postman | WARNING | `database/sql/du_lieu_mau_webshop.sql:20–25,183–211` ghi hash mẫu ngẫu nhiên, admin tắt, session/token mẫu hết hạn. `resources/js/mocks/operations.json:6,17,28,39,50` có 5 hash, gồm admin mô phỏng đang bật trong JSON. Chưa thấy import JSON này vào app hoặc hash trong JS đã kiểm. Cần xác nhận nguồn gốc trước public. README dùng placeholder. Postman chứa ID workspace, bộ danh mục và biến thử. Không thấy khóa thật. |
| Đối chiếu giá trị bí mật | PASS | So khớp cục bộ giá trị APP_KEY, DB_PASSWORD, 3 biến payOS, GHN_TOKEN và GHN_SHOP_ID với nội dung lịch sử đã lọc, log, cache bootstrap, build. Không thấy chuỗi trùng nguyên giá trị. Quét thêm mẫu private key, bearer, URI có mật khẩu, token phổ biến và chuỗi dài. Không giải mã hash, không thử khóa. Không bao phủ steganography, giá trị bị chia nhỏ, reflog hoặc đối tượng không tham chiếu. |
| Composer | FAIL | DT-02. Composer 2.10.3, manifest hợp lệ, 33 bản ghi cảnh báo, không có gói bị đánh dấu abandoned. |
| npm và frontend | PASS | npm 10.9.2 báo 0 cảnh báo trên 213 dependency theo metadata kể cả dev. Axios nằm ở devDependencies nhưng được import vào bundle. Không thấy deprecation trong lock. [Node 22](https://nodejs.org/en/about/previous-releases) thuộc LTS, máy dùng 22.16.0. [Vite 6.4](https://vite.dev/releases) còn nhận bản vá theo lịch công bố tại thời điểm tra cứu. Kiểm tra bản vá Node trước build chính thức. |
| Lock file và chuỗi cung ứng | WARNING | Có cả hai lock. npm lock v3, 6 mục inBundle của bộ WASM không có integrity riêng. Các mục còn lại có integrity và URL npm registry. esbuild và fsevents có install script. Composer dist trỏ api.github.com. Giữ npm ci, composer install từ lock đã duyệt, cân nhắc minimum-stability stable. Không kiểm chứng chữ ký provenance hay tình trạng duy trì từng package gián tiếp. |
| CI/CD, quyền secret, reverse proxy và dịch vụ nội bộ | NOT TESTED | Không thấy workflow CI/CD hoặc cấu hình proxy production trong Git đã duyệt. Chưa biết document root, trusted proxy, ACL, quyền CI, giới hạn tài nguyên, network nội bộ và chính sách secret trên host. |
| Theo dõi sự cố và phục hồi | NOT TESTED | Mã có Log::notice và Log::warning cho payment và lịch sử kho/trạng thái. DT-11. Chưa xác minh cảnh báo trực ca, nhật ký đăng nhập admin, thời gian phát hiện, sao lưu hay diễn tập phục hồi. |

## Phụ lục 1. Nhật ký kiểm thử

| Công cụ và phạm vi | Kết quả |
|---|---|
| `php -l` cho các tệp PHP được Git theo dõi, trừ Blade | 63/64 hợp lệ. Chỉ `tests/Feature/VoucherTest.php:253` lỗi cú pháp. |
| PHPUnit 11.5.58 chạy chọn tệp | **25/25 test qua, 146 assertions**. PaymentTest 17, GhnShippingTest 4, AddressBookTest 2 và 2 ExampleTest. Hai bài ví dụ chỉ kiểm tra cơ bản. |
| Kiểm tra PHP bổ sung trong bộ nhớ | **19/19 đạt**. Hai kiểm tra tổng hợp middleware trên 75 route đã nạp, 3 kiểm tra vai trò và trường ẩn, 2 kiểm tra 401/403 ở middleware, 1 từ chối OTP ngoài local, 4 số lượng không hợp lệ, 4 lựa chọn dòng, 3 quy tắc phí. Có kiểm tra riêng danh sách middleware của CRUD cũ ở DT-01. |
| Mô phỏng COD và voucher cô lập | **6/6 đạt**. Dùng phần khai báo bảng ở `tests/Feature/VoucherTest.php:43–63` trong SQLite RAM và migration voucher trên vùng nhớ đó, giả lập OTP và dữ liệu hiển thị giỏ, tắt GHN. Kiểm tra báo giá không tiêu lượt, từ chối tổng lệch, rollback, gửi trùng, tồn và giá lưu, hết lượt. Tiền hàng 100.000, giảm 10.000, phí 20.000, tổng 110.000 đồng. Hai lần cùng UUID chỉ ghi một đơn, tồn từ 2 còn 1. Không chạy nguyên lớp VoucherTest. |
| `composer --no-plugins --no-scripts validate --no-check-publish`, `composer --no-plugins --no-scripts audit --locked --format=json --no-interaction` | Manifest hợp lệ. Audit trả mã 1 vì có cảnh báo, không chạy fix. |
| `npm.cmd ls --depth=0 --offline`, `npm.cmd audit --ignore-scripts --json --fetch-retries=0` | Liệt kê thành công, audit trả mã 0. Cả hai công cụ audit ban đầu gặp lỗi phân giải DNS trong sandbox, sau đó truy vấn registry thành công. |

PHPUnit lần đầu không mở được đường dẫn bootstrap trong XML trên máy này dù tệp autoload tồn tại. Lần chạy đạt dùng `--no-configuration`, đặt biến riêng cho tiến trình và tự chọn tệp. Đã ép APP_ENV testing, APP_KEY ngẫu nhiên, SQLite :memory:, session/cache array, log null, mail array, queue sync, khóa đối tác giả và view tạm. PaymentTest thay transport bằng MockHandler, GHN dùng Http::fake. Không chạy lại câu lệnh dưới đây trên cấu hình thường nếu chưa cô lập tương đương.

```sh
php vendor/bin/phpunit --no-configuration --do-not-cache-result --testdox tests/Feature/PaymentTest.php tests/Feature/GhnShippingTest.php tests/Feature/AddressBookTest.php tests/Feature/ExampleTest.php tests/Unit/ExampleTest.php
```

**Phần còn thiếu** gồm toàn bộ VoucherTest, kiểm thử HTTP cookie/CSRF trên trình duyệt, đăng nhập thật và vòng đời token từ đầu đến cuối, hai phiên thao tác cùng kho trên PostgreSQL, cấu hình CDN, kiểm thử tải, kết nối dịch vụ thật và khôi phục backup. Các kiểm tra PHP bổ sung chạy từ bộ nhớ, không thêm tệp test vào dự án. Kết quả không phải chứng nhận an toàn tuyệt đối.

## Phụ lục 2. Đối chiếu toàn bộ cảnh báo Composer

Nguồn là trường link từ kết quả Composer audit theo lock. Có **8 HIGH, 21 MEDIUM, 4 LOW**. CVE-2026-149630 xuất hiện ở hai gói. Danh sách này cung cấp nguồn để rà soát điều kiện từng bản vá trong DT-02.

| STT | Gói | Mức nguồn | Tham chiếu |
|---:|---|---|---|
| 1 | guzzlehttp/guzzle | HIGH | [GHSA-jxpx-53gf-mvvw](https://github.com/guzzle/guzzle/security/advisories/GHSA-jxpx-53gf-mvvw) |
| 2 | laravel/framework | MEDIUM | [GHSA-4829-mfp9-g3rr](https://github.com/laravel/framework/security/advisories/GHSA-4829-mfp9-g3rr) |
| 3 | laravel/framework | MEDIUM | [GHSA-mgcq-m6gm-6rf9](https://github.com/laravel/framework/security/advisories/GHSA-mgcq-m6gm-6rf9) |
| 4 | laravel/framework | MEDIUM | [GHSA-95r9-r7qm-3h5q](https://github.com/laravel/framework/security/advisories/GHSA-95r9-r7qm-3h5q) |
| 5 | laravel/framework | MEDIUM | [GHSA-584h-q53v-xhgf](https://github.com/laravel/framework/security/advisories/GHSA-584h-q53v-xhgf) |
| 6 | laravel/framework | MEDIUM | [GHSA-ghf7-h74p-xxrm](https://github.com/laravel/framework/security/advisories/GHSA-ghf7-h74p-xxrm) |
| 7 | laravel/framework | MEDIUM | [GHSA-fm9p-5jp3-v552](https://github.com/laravel/framework/security/advisories/GHSA-fm9p-5jp3-v552) |
| 8 | laravel/pint | MEDIUM | [GHSA-x3fj-vxgr-g763](https://github.com/laravel/pint/security/advisories/GHSA-x3fj-vxgr-g763) |
| 9 | symfony/error-handler | MEDIUM | [CVE-2026-149630](https://symfony.com/cve-2026-149630) |
| 10 | symfony/http-foundation | HIGH | [CVE-2026-149628](https://symfony.com/cve-2026-149628) |
| 11 | symfony/http-foundation | HIGH | [CVE-2026-151726](https://symfony.com/cve-2026-151726) |
| 12 | symfony/http-foundation | MEDIUM | [CVE-2026-151222](https://symfony.com/cve-2026-151222) |
| 13 | symfony/http-foundation | LOW | [CVE-2026-150267](https://symfony.com/cve-2026-150267) |
| 14 | symfony/http-foundation | MEDIUM | [CVE-2026-149601](https://symfony.com/cve-2026-149601) |
| 15 | symfony/http-foundation | MEDIUM | [CVE-2026-149622](https://symfony.com/cve-2026-149622) |
| 16 | symfony/http-foundation | HIGH | [CVE-2026-149603](https://symfony.com/cve-2026-149603) |
| 17 | symfony/http-foundation | MEDIUM | [CVE-2026-149602](https://symfony.com/cve-2026-149602) |
| 18 | symfony/http-kernel | MEDIUM | [CVE-2026-149636](https://symfony.com/cve-2026-149636) |
| 19 | symfony/http-kernel | MEDIUM | [CVE-2026-149646](https://symfony.com/cve-2026-149646) |
| 20 | symfony/http-kernel | HIGH | [CVE-2026-149617](https://symfony.com/cve-2026-149617) |
| 21 | symfony/http-kernel | MEDIUM | [CVE-2026-149623](https://symfony.com/cve-2026-149623) |
| 22 | symfony/http-kernel | MEDIUM | [CVE-2026-149618](https://symfony.com/cve-2026-149618) |
| 23 | symfony/http-kernel | MEDIUM | [CVE-2026-149630](https://symfony.com/cve-2026-149630) |
| 24 | symfony/mailer | LOW | [CVE-2026-151733](https://symfony.com/cve-2026-151733) |
| 25 | symfony/mailer | MEDIUM | [CVE-2026-149610](https://symfony.com/cve-2026-149610) |
| 26 | symfony/mime | LOW | [CVE-2026-149608](https://symfony.com/cve-2026-149608) |
| 27 | symfony/mime | HIGH | [CVE-2026-149606](https://symfony.com/cve-2026-149606) |
| 28 | symfony/mime | MEDIUM | [CVE-2026-149607](https://symfony.com/cve-2026-149607) |
| 29 | symfony/mime | HIGH | [CVE-2026-149604](https://symfony.com/cve-2026-149604) |
| 30 | symfony/mime | HIGH | [CVE-2026-149605](https://symfony.com/cve-2026-149605) |
| 31 | symfony/routing | MEDIUM | [CVE-2026-149620](https://symfony.com/cve-2026-149620) |
| 32 | symfony/routing | MEDIUM | [CVE-2026-149619](https://symfony.com/cve-2026-149619) |
| 33 | symfony/routing | LOW | [CVE-2026-149621](https://symfony.com/cve-2026-149621) |
