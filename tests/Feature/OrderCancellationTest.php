<?php

namespace Tests\Feature;

use App\Services\PayOSGateway;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\Concerns\CreatesOrderTables;
use Tests\TestCase;

class OrderCancellationTest extends TestCase
{
    use CreatesOrderTables;

    private const ORDERS = '/api/cua-hang/don-hang';

    private const CANCEL = self::ORDERS.'/DH1/huy';

    private const REASON = ['ly_do_huy' => 'Đặt nhầm'];

    protected function setUp(): void
    {
        parent::setUp();
        $this->createOrderTables();
        DB::table('don_hang')->insert([
            'ma_don_hang' => 'DH1', 'sdt_khach_hang' => '0900000000', 'phuong_thuc_thanh_toan' => 'COD',
            'tien_hang' => 120000, 'phi_van_chuyen' => 0, 'tien_giam_gia' => 0,
        ]);
    }

    public function test_only_the_owner_can_cancel_a_registered_order_and_replays_preserve_history(): void
    {
        DB::unprepared('CREATE TABLE khach_hang (id INTEGER PRIMARY KEY, ho_ten, email, so_dien_thoai, diem_tich_luy, dang_hoat_dong);
            INSERT INTO khach_hang (id, dang_hoat_dong) VALUES (1, 1), (2, 1)');
        DB::table('don_hang')->update(['id_khach_hang' => 1, 'trang_thai' => 'CONFIRMED']);
        $this->withSession(['store.customer_id' => 2, 'store.orders.DH1' => true,
            'store.order_lookup.access' => ['code' => null, 'phone' => '0900000000', 'expires_at' => time() + 60],
        ])->postJson(self::CANCEL, self::REASON + ['id_khach_hang' => 1])->assertNotFound();
        $this->withSession(['store.customer_id' => 1]);
        $this->getJson(self::ORDERS)->assertOk()->assertJsonPath('data.0.can_cancel', true);
        $this->postJson(self::CANCEL, ['ly_do_huy' => '  '])->assertJsonValidationErrors('ly_do_huy');
        $this->postJson(self::CANCEL, ['ly_do_huy' => str_repeat('a', 1001)])->assertJsonValidationErrors('ly_do_huy');
        $this->postJson(self::CANCEL, self::REASON)->assertOk()->assertJsonPath('order.trang_thai', 'CANCELLED')
            ->assertJsonPath('order.can_cancel', false)->assertJsonMissingPath('order.sdt_khach_hang')
            ->assertJsonPath('history.0.trang_thai', 'CANCELLED');
        $this->postJson(self::CANCEL, ['ly_do_huy' => 'Lần 2'])->assertOk();
        $this->assertNotNull(DB::table('don_hang')->value('ngay_huy'));
        $this->assertDatabaseHas('don_hang', self::REASON);
        $this->assertDatabaseCount('lich_su_trang_thai_don_hang', 1);
        $this->assertDatabaseHas('lich_su_trang_thai_don_hang', [
            'id_quan_tri_vien' => null, 'ghi_chu' => 'Khách hàng hủy đơn. Đặt nhầm',
        ]);
    }

    public function test_lookup_requires_an_unexpired_matching_guest_grant(): void
    {
        $this->postJson(self::CANCEL, self::REASON)->assertNotFound();
        $grant = ['code' => 'DH1', 'phone' => '0900000000', 'expires_at' => time() + 60];
        foreach ([['phone' => '0900000001'], ['code' => 'DH2'], ['expires_at' => time() - 1]] as $invalid) {
            $this->withSession(['store.order_lookup.access' => $invalid + $grant])
                ->postJson(self::CANCEL, self::REASON)->assertNotFound();
        }
        $this->withSession(['store.order_lookup.access' => $grant]);
        $this->getJson('/api/cua-hang/tra-cuu-don-hang')->assertOk()->assertJsonPath('data.0.can_cancel', true);
        $this->postJson(self::CANCEL, self::REASON)->assertOk()->assertJsonPath('order.can_cancel', false);
    }

    #[TestWith(['PROCESSING', 'UNPAID'])]
    #[TestWith(['SHIPPING', 'UNPAID'])]
    #[TestWith(['DELIVERED', 'UNPAID'])]
    #[TestWith(['PENDING', 'PAID'])]
    public function test_ineligible_orders_are_blocked(string $status, string $payment): void
    {
        DB::table('don_hang')->update(['trang_thai' => $status, 'trang_thai_thanh_toan' => $payment]);
        $this->withSession(['store.orders.DH1' => true]);
        $this->getJson(self::ORDERS.'/DH1')->assertOk()->assertJsonPath('order.can_cancel', false);
        $this->postJson(self::CANCEL, self::REASON)->assertConflict();
        $this->assertDatabaseCount('lich_su_trang_thai_don_hang', 0);
    }

    public function test_missing_second_lot_rolls_back_the_first_return(): void
    {
        foreach ([1, 2] as $lot) {
            DB::table('giao_dich_kho')->insert(['id_don_hang' => 1, 'id_bien_the' => 1,
                'id_lo_hang' => $lot, 'loai_giao_dich' => 'EXPORT', 'so_luong_thay_doi' => -1]);
        }
        $this->withSession(['store.orders.DH1' => true])->postJson(self::CANCEL, self::REASON)->assertConflict();
        $this->assertDatabaseHas('don_hang', ['trang_thai' => 'PENDING', 'ngay_huy' => null]);
        $this->assertDatabaseHas('lo_hang', ['id' => 1, 'so_luong_con_lai' => 2]);
        $this->assertDatabaseHas('bien_the_san_pham', ['id' => 1, 'so_luong_ton' => 2]);
        $this->assertDatabaseCount('giao_dich_kho', 2);
    }

    private function onlineOrder(bool $sent = true): void
    {
        (require database_path('migrations/2026_12_17_130000_create_payments.php'))->up();
        DB::table('don_hang')->update(['phuong_thuc_thanh_toan' => 'PAYOS']);
        DB::table('thanh_toan')->insert([
            'id_don_hang' => 1, 'phuong_thuc' => 'PAYOS', 'ma_thanh_toan' => 1234567890123, 'so_tien' => 120000,
            'ngay_gui' => $sent ? now()->toIso8601String() : null, 'payment_link_id' => $sent ? 'link' : null,
            'het_han_luc' => now()->addMinutes(15)->toIso8601String(),
        ]);
        $this->withSession(['store.orders.DH1' => true]);
    }

    #[TestWith([true])]
    #[TestWith([false])]
    public function test_payos_closes_only_existing_links_and_only_once(bool $sent): void
    {
        $this->onlineOrder($sent);
        $gateway = $this->mock(PayOSGateway::class);
        $gateway->shouldNotReceive('create');
        if ($sent) {
            $data = ['orderCode' => 1234567890123, 'amount' => 120000, 'amountPaid' => 0, 'id' => 'link', 'transactions' => []];
            $gateway->shouldReceive('get')->once()->andReturn(['status' => 'PENDING'] + $data);
            $gateway->shouldReceive('cancel')->once()->andReturn(['status' => 'CANCELLED'] + $data);
        }
        $this->postJson(self::CANCEL, self::REASON)->assertOk()->assertJsonPath('order.trang_thai', 'CANCELLED');
        $this->postJson(self::CANCEL, self::REASON)->assertOk();
        $this->assertDatabaseHas('thanh_toan', ['trang_thai' => 'CANCELLED']);
    }

    public function test_payos_receipt_during_cancellation_prevents_release(): void
    {
        $this->onlineOrder();
        $gateway = $this->mock(PayOSGateway::class);
        $gateway->shouldReceive('get')->once()->andReturn([
            'orderCode' => 1234567890123, 'amount' => 120000, 'amountPaid' => 50000, 'id' => 'link',
            'status' => 'UNDERPAID', 'transactions' => [],
        ]);
        $gateway->shouldNotReceive('cancel');
        $this->postJson(self::CANCEL, self::REASON)->assertConflict();
        $this->getJson(self::ORDERS.'/DH1')->assertOk()->assertJsonPath('order.can_cancel', false);
        $this->postJson(self::CANCEL, self::REASON)->assertConflict();
        $this->assertDatabaseHas('thanh_toan', ['da_nhan' => 50000]);
        $this->assertDatabaseHas('don_hang', ['trang_thai' => 'PENDING']);
    }

    public function test_payos_unavailable_leaves_order_open(): void
    {
        $this->onlineOrder();
        $this->mock(PayOSGateway::class)->shouldReceive('get')->once()->andThrow(new \RuntimeException);
        $this->postJson(self::CANCEL, self::REASON)->assertStatus(503);
        $this->assertDatabaseHas('don_hang', ['trang_thai' => 'PENDING']);
        $this->assertDatabaseHas('thanh_toan', ['trang_thai' => 'PENDING']);
    }

    public function test_review_on_an_earlier_attempt_blocks_cancellation(): void
    {
        $this->onlineOrder();
        DB::table('thanh_toan')->update(['trang_thai' => 'EXPIRED', 'can_doi_soat' => 'Kiểm tra giao dịch']);
        DB::table('thanh_toan')->insert([
            'id_don_hang' => 1, 'phuong_thuc' => 'PAYOS', 'ma_thanh_toan' => 1234567890124,
            'so_tien' => 120000, 'het_han_luc' => now()->addMinutes(15)->toIso8601String(),
        ]);
        $this->mock(PayOSGateway::class)->shouldNotReceive('get', 'cancel', 'create');
        $this->getJson(self::ORDERS.'/DH1')->assertOk()->assertJsonPath('order.can_cancel', false);
        $this->postJson(self::CANCEL, self::REASON)->assertConflict();
    }

    public function test_order_is_rechecked_after_closing_the_link(): void
    {
        $this->onlineOrder();
        $gateway = $this->mock(PayOSGateway::class);
        $data = ['orderCode' => 1234567890123, 'amount' => 120000, 'amountPaid' => 0, 'id' => 'link', 'transactions' => []];
        $gateway->shouldReceive('get')->once()->andReturn(['status' => 'PENDING'] + $data);
        $gateway->shouldReceive('cancel')->once()->andReturnUsing(function () use ($data) {
            DB::table('don_hang')->update(['trang_thai' => 'PROCESSING']);

            return ['status' => 'CANCELLED'] + $data;
        });
        $this->postJson(self::CANCEL, self::REASON)->assertConflict();
        $this->assertDatabaseHas('don_hang', ['trang_thai' => 'PROCESSING', 'ngay_huy' => null]);
        $this->assertDatabaseCount('lich_su_trang_thai_don_hang', 0);
    }
}
