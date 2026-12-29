<?php

namespace Tests\Feature;

use App\Models\Administrator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BannerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'banner_test', 'database.connections.banner_test' => [
            'driver' => 'sqlite', 'database' => ':memory:', 'foreign_key_constraints' => true,
        ]]);
        DB::unprepared("CREATE TABLE danh_muc (id INTEGER PRIMARY KEY, ten TEXT, duong_dan TEXT, dang_hoat_dong INTEGER);
            INSERT INTO danh_muc VALUES (1, 'Yến chưng', 'yen-chung', 1), (2, 'Ẩn', 'an', 0)");
        (require database_path('migrations/2026_12_24_090000_create_banners_table.php'))->up();
        Storage::fake('public');
    }

    private function login(): void
    {
        $admin = new Administrator(['vai_tro' => Administrator::ROLE, 'dang_hoat_dong' => true]);
        $admin->id = 1;
        Sanctum::actingAs($admin, ['admin']);
    }

    private function photo(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('banner.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
        ));
    }

    public function test_homepage_is_public_but_management_requires_admin(): void
    {
        $this->get('/admin/banner')->assertOk();
        $this->getJson('/api/banner')->assertOk()->assertJsonCount(3)->assertJsonPath('0.image', '/image/background/banner_01.png');
        $this->getJson('/api/admin/banner')->assertUnauthorized();
        $this->postJson('/api/admin/banner')->assertUnauthorized();
        $this->patchJson('/api/admin/banner/1', ['active' => false])->assertUnauthorized();
        $this->patchJson('/api/admin/banner/thu-tu', ['ids' => [3, 2, 1]])->assertUnauthorized();
        $this->deleteJson('/api/admin/banner/1')->assertUnauthorized();
    }

    public function test_upload_replace_publish_link_and_remove_banner(): void
    {
        $this->login();
        $this->getJson('/api/admin/banner')->assertJsonCount(3, 'banners')->assertJsonCount(1, 'categories');
        $this->postJson('/api/admin/banner', ['title' => 'Thiếu ảnh'])->assertUnprocessable();
        $this->postJson('/api/admin/banner', ['title' => 'Ảnh lỗi', 'image' => UploadedFile::fake()->createWithContent('bad.jpg', 'text')])
            ->assertUnprocessable();
        $this->patchJson('/api/admin/banner/1', ['category_id' => 2])->assertUnprocessable();
        $banner = $this->post('/api/admin/banner', [
            'title' => 'Hè', 'image' => $this->photo(), 'button' => 'Mua ngay', 'category_id' => '1',
        ])->assertCreated()->json();
        $this->get($banner['image'])->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->getJson('/api/banner')->assertJsonCount(3);
        $path = '/api/admin/banner/'.$banner['id'];
        $this->patchJson($path, ['active' => true])->assertOk();
        $this->getJson('/api/banner')->assertJsonCount(4)->assertJsonPath('3.category', 'yen-chung');
        $new = $this->post($path, [
            '_method' => 'PATCH', 'title' => 'Ưu đãi', 'image' => $this->photo(), 'artwork' => '0',
        ])->assertOk()->json();
        $this->assertNotSame($banner['image'], $new['image']);
        $this->get($banner['image'])->assertNotFound();
        DB::table('danh_muc')->where('id', 1)->update(['dang_hoat_dong' => false]);
        $this->getJson('/api/banner')->assertJsonPath('3.category', null)->assertJsonPath('3.title', 'Ưu đãi');
        $this->deleteJson($path)->assertNoContent();
        $this->get($new['image'])->assertNotFound();
        $this->getJson('/api/banner')->assertJsonCount(3);
    }

    public function test_order_and_visibility_are_preserved_when_all_banners_are_hidden(): void
    {
        $this->login();
        $this->patchJson('/api/admin/banner/thu-tu', ['ids' => [2, 1]])->assertUnprocessable();
        $this->patchJson('/api/admin/banner/thu-tu', ['ids' => [2, 1, 1]])->assertUnprocessable();
        $this->patchJson('/api/admin/banner/thu-tu', ['ids' => [3, 1, 2]])->assertNoContent();
        $this->getJson('/api/banner')->assertJsonPath('0.id', 3);
        foreach ([1, 2, 3] as $id) {
            $this->patchJson('/api/admin/banner/'.$id, ['active' => false])->assertOk();
        }
        $this->getJson('/api/banner')->assertExactJson([]);
        $this->getJson('/api/admin/banner')->assertJsonCount(3, 'banners')->assertJsonPath('banners.0.id', 3);
        $this->patchJson('/api/admin/banner/2', ['active' => true])->assertOk();
        $this->getJson('/api/banner')->assertJsonCount(1)->assertJsonPath('0.id', 2);
    }
}
