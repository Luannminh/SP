<?php

namespace Tests\Feature;

use App\Models\Administrator;
use App\Services\StoreCart;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminProductsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->parse('2026-12-22 18:00:00 UTC'));
        config(['database.default' => 'catalog_test', 'database.connections.catalog_test' => [
            'driver' => 'sqlite', 'database' => ':memory:', 'foreign_key_constraints' => true,
        ]]);
        DB::unprepared(<<<'SQL'
            CREATE TABLE danh_muc (id INTEGER PRIMARY KEY, ten, duong_dan, dang_hoat_dong, thu_tu, url_hinh_anh);
            CREATE TABLE san_pham (id INTEGER PRIMARY KEY, id_danh_muc, ten, duong_dan TEXT UNIQUE, thuong_hieu,
                mo_ta, mo_ta_ngan, thanh_phan, huong_dan_su_dung, dang_hoat_dong INTEGER DEFAULT 1, ngay_cap_nhat);
            CREATE TABLE bien_the_san_pham (id INTEGER PRIMARY KEY, id_san_pham INTEGER, ma_sku TEXT UNIQUE, ten_bien_the,
                don_vi_tinh, gia_ban_le, gia_thung, quy_cach_dong_goi, khoi_luong_gram, so_luong_ton INTEGER DEFAULT 0,
                nguong_ton_thap INTEGER DEFAULT 5, dang_hoat_dong INTEGER DEFAULT 1, ngay_cap_nhat);
            CREATE TABLE lo_hang (id INTEGER PRIMARY KEY, id_bien_the INTEGER, ma_lo, han_su_dung, so_luong_con_lai INTEGER,
                so_luong_ban_dau INTEGER, ngay_cap_nhat);
            CREATE TABLE giao_dich_kho (id_bien_the, id_lo_hang, id_don_hang, id_quan_tri_vien, loai_giao_dich,
                so_luong_thay_doi INTEGER, ton_truoc, ton_sau, ghi_chu);
            CREATE TABLE hinh_anh_san_pham (id INTEGER PRIMARY KEY, id_san_pham INTEGER, url_hinh_anh, van_ban_thay_the,
                la_anh_chinh INTEGER DEFAULT 0, thu_tu INTEGER DEFAULT 0);
            CREATE TABLE don_hang (id, trang_thai);
            CREATE TABLE chi_tiet_don_hang (id_don_hang, id_bien_the, so_luong, so_luong_quy_doi);
            INSERT INTO danh_muc VALUES (1,'Yến', 'yen', 1, 0, NULL);
            INSERT INTO san_pham (id, id_danh_muc, ten, duong_dan) VALUES (1,1,'Yến chưng','yen-chung'), (2,1,'Sữa','sua');
            INSERT INTO bien_the_san_pham (id, id_san_pham, ma_sku, ten_bien_the, don_vi_tinh, gia_ban_le, so_luong_ton, dang_hoat_dong)
                VALUES (1,1,'DT-70','70ml','Hũ',100,10,1), (2,1,'DT-80','80ml','Hũ',200,2,1),
                       (3,1,'DT-90','90ml','Hũ',300,4,0), (4,1,'DT-100','100ml','Hũ',400,8,1);
            INSERT INTO lo_hang (id_bien_the, ma_lo, han_su_dung, so_luong_con_lai)
                VALUES (1,'A','2026-12-22',7), (1,'B','2026-12-23',3), (2,'C','2026-12-24',5), (3,'D','2026-12-24',4);
        SQL);
        (require database_path('migrations/2026_12_23_120000_add_variant_primary_image.php'))->up();
    }

    private function login(): void
    {
        $admin = new Administrator(['vai_tro' => Administrator::ROLE, 'dang_hoat_dong' => true]);
        $admin->id = 1;
        Sanctum::actingAs($admin, ['admin']);
    }

    public function test_same_usable_stock_for_admin_storefront_and_cart(): void
    {
        $this->login();
        $this->getJson('/api/admin/san-pham?q=dt-70&include_variants=1')->assertOk()
            ->assertJsonPath('total', 1)->assertJsonCount(4, 'data.0.variants')
            ->assertJsonPath('summary.total', 2)->assertJsonPath('summary.low', 2)->assertJsonPath('summary.expiring', 3)
            ->assertJsonPath('data.0.variants.0.available_stock', 3);
        $this->getJson('/api/admin/san-pham/1')->assertOk()->assertJsonCount(4, 'lots')
            ->assertJsonPath('today', '2026-12-23')->assertJsonPath('variants.1.available_stock', 2);
        $this->getJson('/api/admin/bien-the?id_san_pham=1')->assertOk()->assertJsonPath('data.3.available_stock', 0);
        $this->getJson('/api/san-pham')->assertOk()->assertJsonPath('0.quantity', 5)->assertJsonPath('1.quantity', 0);
        $this->getJson('/api/san-pham/1')->assertOk()->assertJsonCount(3, 'variants')
            ->assertJsonPath('variants.0.stock', 3)->assertJsonPath('variants.1.stock', 2)->assertJsonPath('variants.2.stock', 0);
        $lines = app(StoreCart::class)->present(collect([1, 2, 3, 4])->map(fn ($id) => [
            'variant_id' => $id, 'unit' => 'LE', 'quantity' => 1,
        ]));
        $this->assertSame([3, 2, 0, 0], $lines->pluck('stock')->all());
    }

    public function test_create_hidden_product_then_add_sku_and_receive_stock(): void
    {
        $this->login();
        $this->postJson('/api/admin/san-pham', [
            'id_danh_muc' => 1, 'ten' => 'Hộp quà', 'duong_dan' => 'hop-qua', 'dang_hoat_dong' => false,
        ])->assertCreated()->assertJsonPath('id', 3);
        $this->getJson('/api/san-pham/3')->assertNotFound();
        $data = ['id_san_pham' => 3, 'ma_sku' => 'HQ', 'ten_bien_the' => 'Hộp', 'don_vi_tinh' => 'Hộp', 'gia_ban_le' => 300];
        $this->postJson('/api/admin/bien-the', $data)->assertCreated()->assertJsonPath('id', 5);
        $this->postJson('/api/admin/bien-the', $data)->assertUnprocessable();
        $this->patchJson('/api/admin/bien-the/5', ['so_luong_ton' => 90])->assertUnprocessable();
        $this->postJson('/api/admin/lo-hang', [
            'id_bien_the' => 5, 'ma_lo' => 'HQ-1', 'so_luong_ban_dau' => 6, 'han_su_dung' => '2027-05-01',
        ])->assertCreated();
        $this->patchJson('/api/admin/san-pham/3', ['dang_hoat_dong' => true])->assertOk();
        $this->getJson('/api/san-pham/3')->assertOk()->assertJsonPath('variants.0.stock', 6);
        $this->assertDatabaseHas('giao_dich_kho', ['id_bien_the' => 5, 'ton_sau' => 6]);
    }

    public function test_hiding_a_variant_preserves_inventory_and_excludes_it_from_sales(): void
    {
        $this->login();
        $this->patchJson('/api/admin/bien-the/1', ['dang_hoat_dong' => false])->assertOk();
        $this->getJson('/api/admin/san-pham/1')->assertJsonPath('variants.0.dang_hoat_dong', 0)
            ->assertJsonPath('variants.0.so_luong_ton', 10);
        $this->getJson('/api/san-pham/1')->assertJsonCount(2, 'variants')->assertJsonPath('variants.0.id', 2);
        $this->getJson('/api/san-pham')->assertJsonPath('0.quantity', 2)->assertJsonPath('0.price', 200);
        $cart = fn () => app(StoreCart::class)->present(collect([['variant_id' => 1, 'unit' => 'LE', 'quantity' => 1]]))->first();
        $this->assertSame(0, $cart()['stock']);
        $this->patchJson('/api/admin/bien-the/1', ['dang_hoat_dong' => true])->assertOk();
        $this->assertSame(3, $cart()['stock']);
        $this->getJson('/api/san-pham/1')->assertJsonPath('variants.0.id', 1);
    }

    public function test_variant_photos_are_scoped_to_the_product_and_fall_back_when_detached_or_deleted(): void
    {
        $this->login();
        DB::table('hinh_anh_san_pham')->insert([
            ['id_san_pham' => 1, 'url_hinh_anh' => '/image/main.png', 'la_anh_chinh' => true],
            ['id_san_pham' => 1, 'url_hinh_anh' => '/image/variant.png', 'la_anh_chinh' => false],
            ['id_san_pham' => 2, 'url_hinh_anh' => '/image/other.png', 'la_anh_chinh' => true],
        ]);
        $this->patchJson('/api/admin/bien-the/1', ['id_anh_chinh' => 3])->assertUnprocessable()->assertJsonValidationErrors('id_anh_chinh');
        $this->postJson('/api/admin/bien-the', [
            'id_san_pham' => 1, 'ma_sku' => 'NEW', 'ten_bien_the' => 'Hộp', 'don_vi_tinh' => 'Hộp', 'gia_ban_le' => 999,
            'id_anh_chinh' => 3,
        ])->assertUnprocessable()->assertJsonValidationErrors('id_anh_chinh');
        $this->patchJson('/api/admin/bien-the/1', ['id_anh_chinh' => 2])->assertOk();
        $this->patchJson('/api/admin/bien-the/2', ['id_anh_chinh' => 2])->assertOk();
        $this->getJson('/api/san-pham/1')->assertJsonPath('image_url', '/image/main.png')
            ->assertJsonPath('images.1.id', 2)->assertJsonPath('variants.0.image_id', 2)->assertJsonPath('variants.1.image_id', 2);
        $cart = fn () => app(StoreCart::class)->present(collect([1, 2])->map(fn ($id) => [
            'variant_id' => $id, 'unit' => 'LE', 'quantity' => 1,
        ]))->pluck('image_url')->all();
        $this->assertSame(['/image/variant.png', '/image/variant.png'], $cart());
        $this->patchJson('/api/admin/bien-the/1', ['id_anh_chinh' => null])->assertOk();
        $this->assertSame(['/image/main.png', '/image/variant.png'], $cart());
        $this->deleteJson('/api/admin/hinh-anh/2')->assertNoContent();
        $this->assertSame(['/image/main.png', '/image/main.png'], $cart());
        $this->getJson('/api/san-pham/1')->assertJsonPath('variants.1.image_id', null);
    }

    public function test_image_upload_authorization_validation_order_and_primary(): void
    {
        Storage::fake('public');
        $url = '/api/admin/san-pham/1/tai-anh';
        $this->postJson($url)->assertUnauthorized();
        $this->login();
        $this->postJson($url, ['images' => [UploadedFile::fake()->createWithContent('fake.png', 'abc')]])->assertUnprocessable();
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
        $this->postJson($url, ['images' => [
            UploadedFile::fake()->createWithContent('first.png', $png),
            UploadedFile::fake()->createWithContent('second.png', $png),
        ]])->assertCreated();
        $images = $this->getJson('/api/admin/san-pham/1')->assertJsonCount(2, 'images')->json('images');
        $this->assertSame(1, $images[0]['la_anh_chinh']);
        $this->get($images[0]['url_hinh_anh'])->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->patchJson('/api/admin/san-pham/2/thu-tu-anh', ['ids' => [2, 1]])->assertUnprocessable();
        $this->patchJson('/api/admin/san-pham/1/thu-tu-anh', ['ids' => [2, 1]])->assertNoContent();
        $this->getJson('/api/admin/san-pham/1')->assertJsonPath('images.0.id', 2);
        $this->patchJson('/api/admin/hinh-anh/2', ['la_anh_chinh' => true])->assertOk();
        $this->getJson('/api/san-pham/1')->assertJsonPath('image_url', $images[1]['url_hinh_anh']);
        $this->assertDatabaseHas('hinh_anh_san_pham', ['id' => 1, 'la_anh_chinh' => 0]);
    }
}
