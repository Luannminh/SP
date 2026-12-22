<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AddressBookTest extends TestCase
{
    private const URL = '/api/cua-hang/dia-chi';
    private const ENTRY = [
        'ten_nguoi_nhan' => 'An', 'so_dien_thoai' => '0900000000', 'la_mac_dinh' => true,
        'dia_chi' => '15 Thùy Vân', 'ghn_province_id' => 10, 'ghn_ward_id' => 20,
    ];

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'database.default' => 'address_test',
            'database.connections.address_test' => ['driver' => 'sqlite', 'database' => ':memory:'],
            'services.ghn.enabled' => true, 'services.ghn.token' => 'test', 'services.ghn.shop_id' => 9,
        ]);
        DB::unprepared(<<<'SQL'
            CREATE TABLE khach_hang (id INTEGER PRIMARY KEY, ho_ten, email, so_dien_thoai, diem_tich_luy, dang_hoat_dong);
            INSERT INTO khach_hang VALUES (1, 'An', NULL, '0900000000', 0, 1);
            CREATE TABLE dia_chi_khach_hang (id INTEGER PRIMARY KEY, id_khach_hang INTEGER, dia_chi, ten_nguoi_nhan,
                so_dien_thoai, tinh_thanh, phuong_xa, la_mac_dinh, ghn_province_id INTEGER, ghn_ward_id INTEGER);
            INSERT INTO dia_chi_khach_hang (id_khach_hang, dia_chi, la_mac_dinh) VALUES (1, 'Cũ', 1), (2, 'Khác', 1);
        SQL);
        Http::preventStrayRequests();
        Http::fake([
            '*/province/all?*' => Http::response(['code' => 200, 'data' => [['_id' => 10, 'name' => 'Hồ Chí Minh']]]),
            '*/ward/all-by-province-id?*' => Http::response(['code' => 200, 'data' => [['_id' => 20, 'name' => 'Phường Vũng Tàu']]]),
        ]);
        $this->withSession(['store.customer_id' => 1]);
    }

    public function test_region_is_verified_and_names_come_from_ghn(): void
    {
        $this->postJson(self::URL, ['ghn_ward_id' => 99] + self::ENTRY)->assertJsonValidationErrors('ward_id');
        $this->postJson(self::URL, ['ghn_province_id' => null] + self::ENTRY)->assertJsonValidationErrors('ghn_province_id');
        $this->postJson(self::URL, self::ENTRY + ['tinh_thanh' => 'Sai', 'phuong_xa' => 'Sai'])
            ->assertOk()->assertJsonPath('ghn', true)->assertJsonCount(2, 'addresses')
            ->assertJsonPath('addresses.0.ghn_ward_id', 20)->assertJsonPath('addresses.0.tinh_thanh', 'Hồ Chí Minh')
            ->assertJsonPath('addresses.0.phuong_xa', 'Phường Vũng Tàu');
        $this->assertDatabaseHas('dia_chi_khach_hang', ['id' => 1, 'la_mac_dinh' => 0]);
        $this->assertDatabaseHas('dia_chi_khach_hang', ['id' => 2, 'la_mac_dinh' => 1]);
        $this->patchJson(self::URL.'/2', self::ENTRY)->assertNotFound();
        $this->deleteJson(self::URL.'/2')->assertNotFound();
    }

    public function test_legacy_detail_is_not_duplicated_and_manual_area_edit_invalidates_ids(): void
    {
        $this->patchJson(self::URL.'/1', ['dia_chi' => '15 Thùy Vân, Phường Vũng Tàu, Hồ Chí Minh'] + self::ENTRY)
            ->assertOk()->assertJsonPath('addresses.0.dia_chi', '15 Thùy Vân');
        config(['services.ghn.enabled' => false]);
        $this->patchJson(self::URL.'/1', self::ENTRY + ['tinh_thanh' => 'Hồ Chí Minh', 'phuong_xa' => 'Phường khác'])
            ->assertOk()->assertJsonPath('addresses.0.ghn_ward_id', null)->assertJsonPath('addresses.0.ghn_province_id', null);
        $this->deleteJson(self::URL.'/1')->assertOk()->assertJsonCount(0, 'addresses');
        Http::assertSentCount(2);
    }
}
