<?php

namespace Tests\Feature;

use App\Models\Administrator;
use App\Services\PayOSGateway;
use App\Services\StoreCart;
use App\Services\StoreOtp;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\Concerns\CreatesOrderTables;
use Tests\TestCase;

class VoucherTest extends TestCase
{
    use CreatesOrderTables;

    private const ADMIN = '/api/admin/khuyen-mai';

    private const WALLET = '/api/cua-hang/voucher';

    private const CHECK = '/api/cua-hang/khuyen-mai/kiem-tra';

    private const PLACE = '/api/cua-hang/dat-hang';

    private const CART = ['items' => ['1:LE'], 'ma_khuyen_mai' => 'sale'];

    private const SHIPPING = ['ma_khuyen_mai_van_chuyen' => 'ship'];

    private const VOUCHER = [
        'ma' => 'sale', 'ten' => 'Sale', 'loai_giam_gia' => 'PERCENTAGE', 'gia_tri_giam' => 12.5,
        'muc_giam_toi_da' => 10000, 'gioi_han_su_dung' => 1,
        'ngay_bat_dau' => '2026-01-01T00:00:00+07:00', 'ngay_ket_thuc' => '2027-01-01T00:00:00+07:00',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.ghn.enabled' => false]);
        $this->travelTo(now()->setDate(2026, 6, 1));
        $this->createOrderTables();
    }

    private function admin(): void
    {
        $admin = new Administrator(['vai_tro' => 'ADMIN', 'dang_hoat_dong' => true]);
        $admin->id = 1;
        Sanctum::actingAs($admin, ['admin']);
    }

    private function createWallet(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE khach_hang (id INTEGER PRIMARY KEY, ho_ten, email, so_dien_thoai, diem_tich_luy, dang_hoat_dong);
            INSERT INTO khach_hang (id, dang_hoat_dong) VALUES (1, 1), (2, 1);
        SQL);
        (require database_path('migrations/2026_12_24_100000_create_customer_vouchers.php'))->up();
    }

    public function test_customers_can_only_manage_their_own_saved_codes_without_consuming_a_use(): void
    {
        $this->createWallet();
        $this->getJson(self::WALLET)->assertUnauthorized();
        $this->postJson(self::WALLET, ['ma' => 'sale'])->assertUnauthorized();
        $this->deleteJson(self::WALLET.'/1')->assertUnauthorized();
        $this->admin();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        $this->withSession(['store.customer_id' => 1]);
        $this->getJson(self::WALLET)->assertExactJson([]);
        $this->postJson(self::WALLET, ['ma' => 'invalid'])->assertJsonValidationErrors('ma');
        $this->postJson(self::WALLET, ['ma' => 'sale'])->assertOk()->assertJsonPath('0.saved', true)
            ->assertJsonPath('0.ma', 'SALE')->assertJsonPath('0.unavailable', null);
        $this->postJson(self::WALLET, ['ma' => 'SALE'])->assertJsonCount(1);
        $this->assertDatabaseHas('khuyen_mai', ['ma' => 'SALE', 'so_lan_da_dung' => 0]);
        $this->withSession(['store.customer_id' => 2]);
        $this->getJson(self::WALLET)->assertExactJson([]);
        $this->deleteJson(self::WALLET.'/1')->assertExactJson([]);
        $this->withSession(['store.customer_id' => 1]);
        $this->getJson(self::WALLET)->assertJsonCount(1);
        $this->patchJson(self::ADMIN.'/1', ['ma' => 'PRIVATE'])->assertOk();
        $this->getJson(self::WALLET)->assertExactJson([]);
        $this->postJson(self::WALLET, ['ma' => 'PRIVATE'])->assertJsonPath('0.saved', true);
        $this->deleteJson(self::WALLET.'/1')->assertExactJson([]);
        $this->assertDatabaseCount('voucher_da_luu', 0);
        $this->assertDatabaseCount('khuyen_mai', 1);
    }

    public function test_public_offers_and_saved_shipping_vouchers_follow_availability(): void
    {
        $this->createWallet();
        $this->admin();
        $this->postJson(self::ADMIN, ['hien_thi_tai_khoan' => true, 'pham_vi_ap_dung' => 'SHIPPING'] + self::VOUCHER)->assertCreated();
        $this->withSession(['store.customer_id' => 1]);
        $this->getJson(self::WALLET)->assertJsonPath('0.saved', false)->assertJsonPath('0.pham_vi_ap_dung', 'SHIPPING');
        $this->postJson(self::WALLET, ['ma' => 'sale'])->assertJsonPath('0.saved', true);
        $this->patchJson(self::ADMIN.'/1/trang-thai', ['dang_hoat_dong' => false])->assertOk();
        $this->getJson(self::WALLET)->assertJsonPath('0.unavailable', 'Mã khuyến mãi không khả dụng.');
        $this->withSession(['store.customer_id' => 2]);
        $this->getJson(self::WALLET)->assertExactJson([]);
        $this->patchJson(self::ADMIN.'/1/trang-thai', ['dang_hoat_dong' => true])->assertOk();
        DB::table('khuyen_mai')->update(['so_lan_da_dung' => 1]);
        $this->getJson(self::WALLET)->assertExactJson([]);
        $this->postJson(self::WALLET, ['ma' => 'sale'])->assertJsonValidationErrors('ma');
        $this->travelTo(now()->setDate(2027, 1, 2));
        $this->withSession(['store.customer_id' => 1]);
        $this->getJson(self::WALLET)->assertJsonPath('0.unavailable', 'Mã khuyến mãi đã hết hạn.');
    }

    private function cart(int $price = 100000): void
    {
        $this->withSession(['store.cart' => ['1:LE' => ['quantity' => 1]]]);
        $this->partialMock(StoreCart::class)->shouldReceive('present')->andReturn(collect([[
            'variant_id' => 1, 'quantity' => 1, 'factor' => 1, 'stock' => 2, 'weight_grams' => 250, 'price' => $price,
            'subtotal' => $price, 'name' => 'A', 'variant' => 'B', 'sku' => 'C', 'label' => 'LE',
        ]]));
    }

    public function test_admin_voucher_page_loads_directly_and_the_api_requires_login(): void
    {
        $this->withoutVite()->get('/admin/khuyen-mai')->assertOk()->assertViewIs('app');
        $this->getJson(self::ADMIN)->assertUnauthorized();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertUnauthorized();
    }

    public function test_admin_access_validation_and_lifecycle(): void
    {
        $this->admin();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated()->assertJsonPath('ma', 'SALE');
        $this->postJson(self::ADMIN, self::VOUCHER)->assertJsonValidationErrors('ma');
        $this->patchJson(self::ADMIN.'/1', ['gia_tri_giam' => 101])->assertJsonValidationErrors('gia_tri_giam');
        $this->patchJson(self::ADMIN.'/1', ['ngay_ket_thuc' => self::VOUCHER['ngay_bat_dau']])->assertJsonValidationErrors('ngay_ket_thuc');
        $this->patchJson(self::ADMIN.'/1/trang-thai', ['dang_hoat_dong' => false])->assertOk();
        $this->getJson(self::ADMIN.'?q=sale&dang_hoat_dong=0')->assertJsonPath('total', 1);
        $this->deleteJson(self::ADMIN.'/1')->assertNoContent();
        $this->getJson(self::ADMIN.'/1')->assertNotFound();
    }

    public function test_quotes_respect_limits_and_never_consume_a_use(): void
    {
        $this->admin();
        $this->cart();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        $this->postJson(self::PLACE.'/bao-gia', ['items' => ['1:LE']])->assertJsonPath('discounted_subtotal', 100000);
        $this->postJson(self::CHECK, self::CART)->assertJsonPath('discounted_subtotal', 90000);
        $this->patchJson(self::ADMIN.'/1', ['muc_giam_toi_da' => null])->assertOk();
        $this->postJson(self::CHECK, self::CART)->assertJsonPath('tien_giam_gia', 12500);
        $this->patchJson(self::ADMIN.'/1', ['loai_giam_gia' => 'FIXED_AMOUNT', 'gia_tri_giam' => 110000])->assertOk();
        $this->postJson(self::CHECK, self::CART)->assertJsonPath('discounted_subtotal', 0);
        foreach (['gia_tri_don_toi_thieu' => 100001, 'dang_hoat_dong' => false,
            'ngay_ket_thuc' => '2026-05-01T00:00:00Z', 'ngay_bat_dau' => '2026-07-01T00:00:00Z'] as $key => $value) {
            $this->patchJson(self::ADMIN.'/1', [$key => $value])->assertOk();
            $this->postJson(self::CHECK, self::CART)->assertJsonValidationErrors('ma_khuyen_mai');
            $this->patchJson(self::ADMIN.'/1', [$key => self::VOUCHER[$key] ?? ($key === 'dang_hoat_dong' ? true : 0)])->assertOk();
        }
        $this->assertDatabaseHas('khuyen_mai', ['so_lan_da_dung' => 0]);
    }

    private function shippingVoucher(array $overrides = []): void
    {
        $this->postJson(self::ADMIN, $overrides + [
            'ma' => 'SHIP', 'pham_vi_ap_dung' => 'SHIPPING', 'gia_tri_giam' => 50,
            'gia_tri_don_toi_thieu' => 100000, 'muc_giam_toi_da' => 12000,
        ] + self::VOUCHER)->assertCreated()->assertJsonPath('pham_vi_ap_dung', 'SHIPPING');
    }

    public function test_shipping_scope_rates_caps_and_minimum_use_the_original_subtotal(): void
    {
        $this->admin();
        $this->cart();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated()->assertJsonPath('pham_vi_ap_dung', 'ORDER');
        $this->postJson(self::ADMIN, ['pham_vi_ap_dung' => 'INVALID'] + self::VOUCHER)->assertJsonValidationErrors('pham_vi_ap_dung');
        $this->shippingVoucher();
        $this->getJson(self::ADMIN.'?pham_vi_ap_dung=SHIPPING')->assertJsonPath('total', 1)->assertJsonPath('data.0.ma', 'SHIP');
        $this->postJson(self::CHECK, ['ma_khuyen_mai' => 'SHIP'] + self::CART)->assertJsonValidationErrors('ma_khuyen_mai');
        $this->postJson(self::CHECK, ['ma_khuyen_mai_van_chuyen' => 'SALE'] + self::CART)->assertJsonValidationErrors('ma_khuyen_mai_van_chuyen');
        $this->postJson(self::CHECK, self::SHIPPING + self::CART)->assertOk()
            ->assertJsonPath('discounted_subtotal', 90000)->assertJsonPath('ma_khuyen_mai_van_chuyen', 'SHIP')
            ->assertJsonPath('shipping', ['standard' => 10000, 'express' => 18000])
            ->assertJsonPath('shipping_discounts', ['standard' => 10000, 'express' => 12000]);
        $onlyShipping = self::SHIPPING + ['items' => ['1:LE']];
        $this->patchJson(self::ADMIN.'/2', ['gia_tri_giam' => 100, 'muc_giam_toi_da' => null])->assertOk();
        $this->postJson(self::CHECK, $onlyShipping)->assertJsonPath('shipping', ['standard' => 0, 'express' => 0])
            ->assertJsonPath('discounted_subtotal', 100000);
        $this->patchJson(self::ADMIN.'/2', ['loai_giam_gia' => 'FIXED_AMOUNT', 'gia_tri_giam' => 25000])->assertOk();
        $this->postJson(self::CHECK, $onlyShipping)->assertJsonPath('shipping', ['standard' => 0, 'express' => 5000]);
        $this->patchJson(self::ADMIN.'/2', ['gia_tri_don_toi_thieu' => 100001])->assertOk();
        $this->postJson(self::CHECK, $onlyShipping)->assertJsonValidationErrors('ma_khuyen_mai_van_chuyen');
        $this->assertEquals(0, DB::table('khuyen_mai')->sum('so_lan_da_dung'));
    }

    #[TestWith([true])]
    #[TestWith([false])]
    public function test_both_vouchers_rollback_replay_and_release_once_on_cancellation(bool $byCustomer): void
    {
        $this->admin();
        $this->cart();
        $this->mock(StoreOtp::class)->shouldIgnoreMissing();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        $this->shippingVoucher();
        $order = self::CART + self::SHIPPING + ['name' => 'Test', 'phone' => '0900000000', 'address' => 'Test',
            'payment' => 'COD', 'request_id' => (string) Str::uuid(), 'shipping' => 'express', 'expected_total' => 108000,
            'phi_van_chuyen' => 0, 'tien_giam_van_chuyen' => 30000];
        $this->postJson(self::PLACE, ['ma_khuyen_mai_van_chuyen' => 'NONE'] + $order)->assertJsonValidationErrors('ma_khuyen_mai_van_chuyen');
        $this->postJson(self::PLACE, ['expected_total' => 90000] + $order)->assertJsonValidationErrors('expected_total');
        $this->assertEquals(0, DB::table('khuyen_mai')->sum('so_lan_da_dung'));
        $this->postJson(self::PLACE, $order)->assertCreated()->assertJsonPath('order.tong_tien', 108000)
            ->assertJsonPath('order.phi_van_chuyen', 18000)->assertJsonPath('order.tien_giam_van_chuyen', 12000)
            ->assertJsonPath('order.ma_khuyen_mai_van_chuyen', 'SHIP')->assertJsonPath('order.ma_khuyen_mai', 'SALE');
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
        $this->postJson(self::PLACE, $order)->assertCreated();
        $this->assertDatabaseCount('don_hang', 1);
        $this->assertSame(2, DB::table('khuyen_mai')->where('so_lan_da_dung', 1)->count());
        $this->withSession(['store.cart' => ['1:LE' => ['quantity' => 1]]]);
        session()->save();
        $this->postJson(self::CHECK, self::SHIPPING + ['items' => ['1:LE']])->assertJsonValidationErrors('ma_khuyen_mai_van_chuyen');
        $code = DB::table('don_hang')->value('ma_don_hang');
        for ($i = 0; $i < 2; $i++) {
            if ($byCustomer) {
                $this->postJson("/api/cua-hang/don-hang/$code/huy", ['ly_do_huy' => 'Đặt nhầm'])
                    ->assertOk()->assertJsonPath('order.trang_thai', 'CANCELLED')->assertJsonPath('order.can_cancel', false);
            } else {
                $this->patchJson('/api/admin/don-hang/1/trang-thai', ['trang_thai' => 'CANCELLED', 'ghi_chu' => 'Test'])->assertOk();
            }
        }
        $this->assertSame(1, DB::table('giao_dich_kho')->where('loai_giao_dich', 'RETURN')->count());
        $this->assertDatabaseHas('lo_hang', ['id' => 1, 'so_luong_con_lai' => 2]);
        $this->assertDatabaseHas('bien_the_san_pham', ['id' => 1, 'so_luong_ton' => 2]);
        $this->assertSame(2, DB::table('khuyen_mai')->where('so_lan_da_dung', 0)->count());
        $this->deleteJson(self::ADMIN.'/2')->assertConflict();
    }

    private function fakeGhn(): void
    {
        config(['services.ghn.enabled' => true, 'services.ghn.token' => 'test', 'services.ghn.shop_id' => 9]);
        Http::preventStrayRequests();
        Http::fake([
            '*/province/all?*' => Http::response(['code' => 200, 'data' => [['_id' => 10, 'name' => 'Hồ Chí Minh']]]),
            '*/ward/all-by-province-id?*' => Http::response(['code' => 200, 'data' => [['_id' => 20, 'name' => 'Phường Vũng Tàu']]]),
            '*/shipping-order/fee' => Http::sequence()
                ->push(['code' => 200, 'data' => ['total' => 23100]])
                ->push(['code' => 200, 'data' => ['total' => 24000]])
                ->push(['code' => 200, 'data' => ['total' => 24000]]),
        ]);
    }

    public function test_free_shipping_uses_subtotal_before_discount_and_ghn_still_requires_an_address(): void
    {
        $this->admin();
        $this->cart(1_000_000);
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        $this->shippingVoucher();
        $this->postJson(self::CHECK, self::CART + self::SHIPPING)->assertJsonValidationErrors('ma_khuyen_mai_van_chuyen');
        $this->postJson(self::PLACE.'/bao-gia', self::CART)
            ->assertJsonPath('discounted_subtotal', 990000)->assertJsonPath('shipping', ['standard' => 0]);

        $this->fakeGhn();
        $this->postJson(self::CHECK, self::CART + self::SHIPPING)->assertJsonValidationErrors('ma_khuyen_mai_van_chuyen');
        $this->assertEquals(0, DB::table('khuyen_mai')->sum('so_lan_da_dung'));
        $this->postJson(self::PLACE.'/bao-gia', self::CART)->assertJsonPath('shipping', []);
        Http::assertNothingSent();
        $this->postJson(self::PLACE.'/bao-gia', self::CART + [
            'address' => '15 Thùy Vân', 'province_id' => 10, 'ward_id' => 20,
        ])->assertJsonPath('shipping', ['standard' => 0]);
    }

    public function test_ghn_requotes_before_placing_a_discounted_order(): void
    {
        $this->admin();
        $this->cart();
        $this->mock(StoreOtp::class)->shouldIgnoreMissing();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        $this->fakeGhn();
        $this->postJson(self::PLACE.'/bao-gia', self::CART)->assertJsonPath('shipping', []);
        Http::assertNothingSent();
        $this->getJson(self::PLACE.'/khu-vuc')->assertJsonPath('areas.10', 'Hồ Chí Minh');
        $data = self::CART + ['address' => '15 Thùy Vân', 'province_id' => 10, 'ward_id' => 20];
        $this->postJson(self::PLACE.'/bao-gia', ['ward_id' => 21] + $data)->assertJsonValidationErrors('ward_id');
        $this->postJson(self::PLACE.'/bao-gia', $data)->assertJsonPath('shipping.standard', 23100);
        $address = '15 Thùy Vân, Phường Vũng Tàu, Hồ Chí Minh';
        Http::assertSent(fn ($request) => $request->method() === 'POST' && $request->hasHeader('ShopId', '9')
            && $request->hasHeader('Token', 'test') && $request['weight'] === 250 && $request['to_address_v2'] === $address
            && $request['is_new_to_address'] && $request['to_ward_id_v2'] === 20);
        $order = $data + ['name' => 'Test', 'phone' => '0900000000', 'payment' => 'COD',
            'request_id' => (string) Str::uuid(), 'shipping' => 'standard', 'expected_total' => 114000];
        $this->postJson(self::PLACE, ['expected_total' => 113100] + $order)->assertJsonValidationErrors('expected_total');
        $this->assertDatabaseCount('don_hang', 0);
        $this->assertDatabaseHas('khuyen_mai', ['so_lan_da_dung' => 0]);
        $this->postJson(self::PLACE, $order)->assertCreated()->assertJsonPath('order.tong_tien', 114000);
        $this->assertDatabaseHas('don_hang', [
            'dia_chi_giao_hang' => $address, 'phi_van_chuyen' => 24000, 'ghn_province_id' => 10,
            'ghn_ward_id' => 20, 'tinh_thanh' => 'Hồ Chí Minh', 'phuong_xa' => 'Phường Vũng Tàu',
        ]);
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
        $this->postJson(self::PLACE, $order)->assertCreated();
        Http::assertSentCount(5);
    }

    public function test_shipping_only_recalculates_the_discount_when_ghn_changes_its_fee(): void
    {
        $this->admin();
        $this->cart();
        $this->mock(StoreOtp::class)->shouldIgnoreMissing();
        $this->shippingVoucher();
        $this->fakeGhn();
        $data = self::SHIPPING + ['items' => ['1:LE'], 'address' => '15 Thùy Vân', 'province_id' => 10, 'ward_id' => 20];
        $this->postJson(self::CHECK, $data)->assertOk()->assertJsonPath('shipping.standard', 11550)
            ->assertJsonPath('shipping_discounts.standard', 11550)->assertJsonPath('tien_giam_gia', 0);
        $order = $data + ['name' => 'Test', 'phone' => '0900000000', 'payment' => 'COD',
            'request_id' => (string) Str::uuid(), 'shipping' => 'standard'];
        $this->postJson(self::PLACE, $order + ['expected_total' => 111550])->assertJsonValidationErrors('expected_total');
        $this->assertDatabaseHas('khuyen_mai', ['ma' => 'SHIP', 'so_lan_da_dung' => 0]);
        $this->postJson(self::PLACE, $order + ['expected_total' => 112000])->assertCreated()
            ->assertJsonPath('order.tong_tien', 112000)->assertJsonPath('order.phi_van_chuyen', 12000)
            ->assertJsonPath('order.tien_giam_van_chuyen', 12000)->assertJsonPath('order.ma_khuyen_mai', null);
        $this->assertDatabaseHas('khuyen_mai', ['ma' => 'SHIP', 'so_lan_da_dung' => 1]);
    }

    #[TestWith([false, 114000])]
    #[TestWith([true, 102000])]
    public function test_payos_uses_saved_ghn_fee_discount_and_price_once_and_never_creates_a_shipment(bool $withShipping, int $total): void
    {
        (require database_path('migrations/2026_12_17_130000_create_payments.php'))->up();
        $this->admin();
        $this->cart();
        $this->fakeGhn();
        $this->mock(StoreOtp::class)->shouldReceive('verify')->twice()->getMock()->shouldIgnoreMissing();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        if ($withShipping) {
            $this->shippingVoucher();
        }
        $gateway = $this->mock(PayOSGateway::class);
        $gateway->shouldReceive('ready')->andReturnTrue();
        $gateway->shouldReceive('get')->once()->andReturnUsing(fn ($code) => [
            'orderCode' => $code, 'amount' => $total, 'amountPaid' => 0, 'id' => 'test',
            'status' => 'PENDING', 'transactions' => [],
        ]);
        $gateway->shouldReceive('create')->once()->andReturnUsing(function ($attempt) use ($total) {
            $this->assertSame($total, $attempt->so_tien);

            return ['amount' => $total, 'orderCode' => $attempt->ma_thanh_toan, 'paymentLinkId' => 'test',
                'checkoutUrl' => 'https://pay.payos.vn/web/test', 'status' => 'PENDING'];
        });
        $order = self::CART + ($withShipping ? self::SHIPPING : []) + ['address' => '15 Thùy Vân', 'province_id' => 10, 'ward_id' => 20,
            'name' => 'Test', 'phone' => '0900000000', 'payment' => 'PAYOS', 'amount' => 1, 'phi_van_chuyen' => 0,
            'request_id' => (string) Str::uuid(), 'shipping' => 'standard', 'expected_total' => $total];
        $this->postJson(self::PLACE, ['expected_total' => 1] + $order)->assertJsonValidationErrors('expected_total');
        $this->assertDatabaseCount('thanh_toan', 0);
        $result = $this->postJson(self::PLACE, $order)->assertCreated()->assertJsonPath('payment.amount', $total)
            ->assertJsonPath('payment.checkoutUrl', 'https://pay.payos.vn/web/test');
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
        $this->postJson(self::PLACE, $order)->assertCreated()->assertJsonPath('payment.id', 1);
        $this->postJson(self::PLACE.'/tra-cuu', $order)->assertJsonPath('code', $result->json('order.ma_don_hang'));
        $this->assertDatabaseHas('don_hang', ['phi_van_chuyen' => $withShipping ? 12000 : 24000,
            'tien_giam_van_chuyen' => $withShipping ? 12000 : 0, 'tien_giam_gia' => 10000]);
        $this->assertSame($withShipping ? 2 : 1, DB::table('khuyen_mai')->where('so_lan_da_dung', 1)->count());
        $this->assertDatabaseHas('chi_tiet_don_hang', ['don_gia' => 100000]);
        $this->assertDatabaseCount('don_hang', 1);
        $this->assertDatabaseCount('thanh_toan', 1);
        $this->assertDatabaseHas('khuyen_mai', ['so_lan_da_dung' => 1]);
        $this->postJson('/api/admin/don-hang/1/thu-cod')->assertConflict();
        $gateway->shouldReceive('get')->once()->andReturnUsing(fn ($code) => [
            'orderCode' => $code, 'amount' => $total, 'amountPaid' => $total, 'id' => 'test',
            'status' => 'PAID', 'transactions' => [[
                'reference' => 'test-iso', 'amount' => $total,
                'transactionDateTime' => now('Asia/Ho_Chi_Minh')->toIso8601String(),
            ]],
        ]);
        $this->artisan('payos:sync')->assertSuccessful();
        $this->getJson('/api/cua-hang/don-hang/'.$result->json('order.ma_don_hang'))
            ->assertOk()->assertJsonPath('order.trang_thai_thanh_toan', 'PAID');
        $this->getJson('/api/admin/don-hang')->assertOk()->assertJsonPath('data.0.trang_thai_thanh_toan', 'PAID');
        $this->getJson('/api/admin/don-hang/1')->assertOk()->assertJsonPath('order.trang_thai_thanh_toan', 'PAID')
            ->assertJsonPath('payments.0.da_nhan', $total)->assertJsonCount(1, 'transactions');
        Http::assertSentCount(4);
    }

    public function test_cod_payment_requires_a_separate_authorized_confirmation(): void
    {
        (require database_path('migrations/2026_12_17_130000_create_payments.php'))->up();
        $this->cart();
        $this->mock(StoreOtp::class)->shouldIgnoreMissing();
        $this->postJson(self::PLACE, ['items' => ['1:LE'], 'name' => 'Test', 'phone' => '0900000000',
            'address' => 'Test', 'payment' => 'COD', 'request_id' => (string) Str::uuid(),
            'shipping' => 'standard', 'expected_total' => 120000])->assertCreated()->assertJsonPath('payment', null);
        $url = '/api/admin/don-hang/1/thu-cod';
        $this->postJson($url)->assertUnauthorized();
        $this->admin();
        $this->postJson($url)->assertConflict();
        DB::table('don_hang')->update(['trang_thai' => 'DELIVERED']);
        $this->assertDatabaseHas('don_hang', ['trang_thai_thanh_toan' => 'UNPAID']);
        $this->postJson($url)->assertOk()->assertJsonPath('order.trang_thai_thanh_toan', 'PAID');
        $this->assertNotNull(DB::table('don_hang')->value('ngay_thanh_toan'));
        $this->assertDatabaseCount('thanh_toan', 0);
    }

    public function test_checkout_only_saves_the_new_default_once_after_matching_the_price(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE khach_hang (id INTEGER PRIMARY KEY, ho_ten, email, so_dien_thoai, diem_tich_luy, dang_hoat_dong);
            INSERT INTO khach_hang VALUES (1, 'An', NULL, '0900000000', 0, 1);
            CREATE TABLE dia_chi_khach_hang (id INTEGER PRIMARY KEY, id_khach_hang, dia_chi, ten_nguoi_nhan,
                so_dien_thoai, tinh_thanh, phuong_xa, la_mac_dinh, ghn_province_id, ghn_ward_id);
            INSERT INTO dia_chi_khach_hang (id_khach_hang, dia_chi, la_mac_dinh) VALUES (1, 'Cũ', 1);
            CREATE TABLE gio_hang (id INTEGER PRIMARY KEY, id_khach_hang INTEGER UNIQUE, ngay_cap_nhat);
            INSERT INTO gio_hang VALUES (1, 1, NULL);
            CREATE TABLE chi_tiet_gio_hang (id_gio_hang, id_bien_the INTEGER, don_vi_tinh, so_luong);
            INSERT INTO chi_tiet_gio_hang VALUES (1, 1, 'LE', 1);
        SQL);
        $this->cart();
        $this->withSession(['store.customer_id' => 1]);
        $order = ['items' => ['1:LE'], 'name' => 'An', 'phone' => '0900000000', 'payment' => 'COD',
            'request_id' => (string) Str::uuid(), 'shipping' => 'standard', 'expected_total' => 120000,
            'save_address' => true, 'make_default' => true, 'address' => '15 Thùy Vân',
            'phuong_xa' => 'Phường Vũng Tàu', 'tinh_thanh' => 'Hồ Chí Minh'];
        $this->postJson(self::PLACE, ['expected_total' => 2000] + $order)->assertJsonValidationErrors('expected_total');
        $this->assertDatabaseCount('dia_chi_khach_hang', 1);
        $this->postJson(self::PLACE, $order)->assertCreated();
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
        $this->postJson(self::PLACE, $order)->assertCreated();
        $this->assertDatabaseCount('dia_chi_khach_hang', 2);
        $this->assertDatabaseHas('dia_chi_khach_hang', ['dia_chi' => 'Cũ', 'la_mac_dinh' => 0]);
        $this->assertDatabaseHas('dia_chi_khach_hang', ['dia_chi' => '15 Thùy Vân', 'la_mac_dinh' => 1]);
        $this->assertDatabaseHas('don_hang', ['dia_chi_giao_hang' => '15 Thùy Vân, Phường Vũng Tàu, Hồ Chí Minh']);
    }

    public function test_order_rollback_retry_and_cancellation(): void
    {
        $this->admin();
        $this->cart();
        $this->mock(StoreOtp::class)->shouldIgnoreMissing();
        $this->postJson(self::ADMIN, self::VOUCHER)->assertCreated();
        $order = self::CART + ['name' => 'Test', 'phone' => '0900000000', 'address' => 'Test',
            'payment' => 'COD', 'request_id' => (string) Str::uuid(), 'shipping' => 'standard', 'expected_total' => 110000];
        $this->postJson(self::PLACE, ['expected_total' => 120000] + $order)->assertJsonValidationErrors('expected_total');
        $this->assertDatabaseHas('khuyen_mai', ['so_lan_da_dung' => 0]);
        $this->postJson(self::PLACE, $order)->assertCreated()->assertJsonPath('order.tong_tien', 110000);
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
        $this->postJson(self::PLACE, $order)->assertCreated();
        $this->assertDatabaseCount('don_hang', 1);
        $this->assertDatabaseHas('khuyen_mai', ['so_lan_da_dung' => 1]);
        $this->withSession(['store.cart' => ['1:LE' => ['quantity' => 1]]]);
        session()->save();
        $this->postJson(self::CHECK, self::CART)->assertJsonValidationErrors('ma_khuyen_mai');
        for ($i = 0; $i < 2; $i++) {
            $this->patchJson('/api/admin/don-hang/1/trang-thai', ['trang_thai' => 'CANCELLED', 'ghi_chu' => 'Test'])->assertOk();
        }
        $this->assertDatabaseHas('khuyen_mai', ['so_lan_da_dung' => 0]);
        $this->deleteJson(self::ADMIN.'/1')->assertConflict();
    }
}
