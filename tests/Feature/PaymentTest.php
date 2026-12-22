<?php

namespace Tests\Feature;

use App\Services\PaymentService;
use App\Services\PayOSGateway;
use Fiber;
use GuzzleHttp\Client;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use PayOS\Core\HTTPClient;
use PayOS\Crypto\CryptoProvider;
use PayOS\Exceptions\ConnectionException;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    private const CODE = 'DH123456789012345678901234';

    private const URL = '/api/cua-hang/thanh-toan/'.self::CODE;

    private const HOOK = '/api/payments/webhook';

    private const LINK = '1234567890abcdef';

    private const CHECKOUT = 'https://pay.payos.vn/web/'.self::LINK;

    private MockHandler $handler;

    private PaymentService $payments;

    private object $order;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'database.default' => 'payment_test',
            'database.connections.payment_test' => ['driver' => 'sqlite', 'database' => ':memory:'],
            'services.ghn.enabled' => true, 'app.url' => 'https://shop.test',
            'services.payos' => ['client_id' => 'dummy', 'api_key' => 'dummy', 'checksum_key' => 'dummy'],
        ]);
        Http::preventStrayRequests();
        DB::unprepared(<<<'SQL'
            CREATE TABLE don_hang (id INTEGER PRIMARY KEY, ma_don_hang TEXT UNIQUE, id_khach_hang INTEGER,
                phuong_thuc_thanh_toan TEXT DEFAULT 'PAYOS', trang_thai TEXT DEFAULT 'PENDING',
                trang_thai_thanh_toan TEXT DEFAULT 'UNPAID', tong_tien INTEGER DEFAULT 120000, ngay_cap_nhat TEXT);
            CREATE TABLE lich_su_trang_thai_don_hang (id INTEGER PRIMARY KEY, id_don_hang INTEGER, trang_thai TEXT, ghi_chu TEXT);
        SQL);
        (require database_path('migrations/2026_12_17_130000_create_payments.php'))->up();
        DB::table('don_hang')->insert(['ma_don_hang' => self::CODE]);
        $this->order = DB::table('don_hang')->first();
        $this->handler = new MockHandler;
        $this->app->instance(PayOSGateway::class, new class($this->handler) extends PayOSGateway
        {
            public function __construct(private MockHandler $handler) {}

            protected function transport(): HTTPClient
            {
                return new HTTPClient(new Client(['handler' => $this->handler]));
            }
        });
        $this->payments = app(PaymentService::class);
        $this->payments->reserve($this->order);
        $this->withSession(['store.orders.'.self::CODE => true]);
        $this->withCredentials()->withCookie(config('session.cookie'), session()->getId());
    }

    private function code(): int
    {
        return DB::table('thanh_toan')->latest('id')->value('ma_thanh_toan');
    }

    private function signed(array $data): array
    {
        return ['code' => '00', 'desc' => 'success', 'success' => true, 'data' => $data,
            'signature' => (new CryptoProvider)->createSignatureFromObj($data, 'dummy')];
    }

    private function response(array $data): Response
    {
        return new Response(200, ['Content-Type' => 'application/json'], json_encode($this->signed($data)));
    }

    private function creation(string $id = self::LINK): Response
    {
        return $this->response(['orderCode' => $this->code(), 'amount' => 120000, 'status' => 'PENDING',
            'paymentLinkId' => $id, 'checkoutUrl' => 'https://pay.payos.vn/web/'.$id, 'currency' => 'VND']);
    }

    private function start(): void
    {
        $this->handler->append($this->creation());
        $this->assertSame(self::CHECKOUT, $this->payments->start($this->order)['checkoutUrl']);
    }

    private function tx(int $amount = 120000, string $ref = 'TX1'): array
    {
        return ['reference' => $ref, 'amount' => $amount, 'transactionDateTime' => now('Asia/Ho_Chi_Minh')->format('Y-m-d H:i:s')];
    }

    private function payload(array $changes = []): array
    {
        return $this->signed($changes + $this->tx() + [
            'accountNumber' => 'test', 'description' => 'Test', 'currency' => 'VND', 'paymentLinkId' => self::LINK,
            'orderCode' => $this->code(), 'desc' => 'Thành công', 'code' => '00', 'virtualAccountName' => '',
        ]);
    }

    private function remote(string $status, array $transactions = [], ?int $paid = null): Response
    {
        return $this->response(['id' => self::LINK, 'orderCode' => $this->code(), 'amount' => 120000,
            'amountPaid' => $paid ?? array_sum(array_column($transactions, 'amount')),
            'status' => $status, 'transactions' => $transactions]);
    }

    public function test_reconciliation_accepts_payos_iso_timestamp_and_deduplicates_local_time_webhook(): void
    {
        $this->start();
        $paidAt = now('Asia/Ho_Chi_Minh')->startOfSecond();
        $tx = ['transactionDateTime' => $paidAt->toIso8601String()] + $this->tx();
        $this->handler->append($this->remote('PAID', [$tx]));
        $this->artisan('payos:sync', ['code' => (string) $this->code()])->assertSuccessful();
        $this->assertDatabaseHas('don_hang', [
            'trang_thai_thanh_toan' => 'PAID', 'ngay_thanh_toan' => $paidAt->toIso8601String(),
            'trang_thai' => 'PENDING',
        ]);
        $this->postJson(self::HOOK, $this->payload(['transactionDateTime' => $paidAt->format('Y-m-d H:i:s')]))->assertOk();
        $this->assertDatabaseHas('thanh_toan', ['trang_thai' => 'PAID', 'da_nhan' => 120000, 'can_doi_soat' => null]);
        $this->assertDatabaseCount('giao_dich_thanh_toan', 1);
        $this->assertDatabaseCount('lich_su_trang_thai_don_hang', 1);
    }

    public function test_webhook_interprets_utc_and_rejects_invalid_calendar_dates(): void
    {
        $this->start();
        foreach (['2026-02-30T12:00:00+07:00', 'tomorrow', '2026-12-17T21:37:55+28:90'] as $invalid) {
            $this->postJson(self::HOOK, $this->payload(['transactionDateTime' => $invalid]))->assertUnprocessable();
        }
        $this->assertDatabaseCount('giao_dich_thanh_toan', 0);
        $paidAt = now('UTC')->startOfSecond();
        $this->postJson(self::HOOK, $this->payload(['transactionDateTime' => $paidAt->toISOString()]))->assertOk();
        $this->assertDatabaseHas('don_hang', ['trang_thai_thanh_toan' => 'PAID',
            'ngay_thanh_toan' => $paidAt->setTimezone('Asia/Ho_Chi_Minh')->toIso8601String()]);
    }

    public function test_concurrent_creation_claims_one_link_and_uses_trusted_return_url(): void
    {
        $this->handler->append(function () {
            Fiber::suspend();

            return $this->creation();
        });
        $first = new Fiber(fn () => $this->payments->start($this->order));
        $first->start();
        $this->assertTrue($first->isSuspended());
        $this->assertNull($this->payments->start($this->order)['checkoutUrl']);
        $first->resume();
        $this->assertSame(self::CHECKOUT, $first->getReturn()['checkoutUrl']);
        $request = json_decode((string) $this->handler->getLastRequest()->getBody(), true);
        $this->assertSame('https://shop.test/thanh-toan/'.self::CODE, $request['returnUrl']);
        $this->assertSame($request['returnUrl'], $request['cancelUrl']);
        $this->assertSame(120000, $request['amount']);
        $this->assertSame($this->code(), $request['orderCode']);
        $this->assertDatabaseCount('thanh_toan', 1);
    }

    public function test_unknown_and_other_customers_order_are_hidden(): void
    {
        $this->getJson(self::URL.'0')->assertNotFound();
        DB::table('don_hang')->update(['id_khach_hang' => 9]);
        $this->getJson(self::URL)->assertNotFound()->assertDontSee('trace');
        $this->postJson(self::URL.'/huy', ['id' => 1])->assertNotFound();
        $this->postJson(self::URL.'/thu-lai', ['id' => 1])->assertNotFound();
        $this->getJson('/api/admin/don-hang/1')->assertUnauthorized();
    }

    public function test_invalid_signature_sample_wrong_link_currency_and_failure_do_not_credit(): void
    {
        $this->start();
        $invalid = $this->payload();
        $invalid['data']['amount']++;
        $this->postJson(self::HOOK, $invalid)->assertBadRequest();
        $this->postJson(self::HOOK, $this->payload(['orderCode' => 123, 'amount' => 3000,
            'paymentLinkId' => '124c33293c43417ab7879e14c8d9eb18']))->assertOk();
        $this->postJson(self::HOOK, $this->payload(['paymentLinkId' => 'other']))->assertUnprocessable();
        $this->postJson(self::HOOK, $this->payload(['currency' => 'USD']))->assertUnprocessable();
        $this->postJson(self::HOOK, $this->payload(['code' => '01']))->assertOk();
        $this->postJson(self::HOOK, $this->payload(['amount' => 0]))->assertUnprocessable();
        $this->assertDatabaseCount('giao_dich_thanh_toan', 0);
        $this->assertDatabaseHas('thanh_toan', ['da_nhan' => 0, 'trang_thai' => 'PENDING']);
    }

    public function test_partial_receipts_and_duplicates_never_double_credit_or_create_shipments(): void
    {
        $this->start();
        $partial = $this->payload(['amount' => 20000]);
        $this->postJson(self::HOOK, $partial)->assertOk();
        $this->postJson(self::HOOK, $partial)->assertOk();
        $this->assertDatabaseHas('thanh_toan', ['da_nhan' => 20000, 'trang_thai' => 'PENDING']);
        $this->postJson(self::HOOK, $this->payload($this->tx(100000, 'TX2')))->assertOk();
        $this->postJson(self::HOOK, $partial)->assertOk();
        $this->handler->append($this->remote('CANCELLED'));
        $this->payments->sync(DB::table('thanh_toan')->first());
        $this->assertDatabaseHas('don_hang', ['trang_thai_thanh_toan' => 'PAID', 'trang_thai' => 'PENDING']);
        $this->assertDatabaseHas('thanh_toan', ['da_nhan' => 120000, 'trang_thai' => 'PAID']);
        $this->assertDatabaseCount('giao_dich_thanh_toan', 2);
        $this->assertDatabaseCount('lich_su_trang_thai_don_hang', 1);
        $this->postJson(self::URL.'/thu-lai', ['id' => 1])->assertConflict();
        Http::assertNothingSent();
    }

    public function test_overpayment_is_recorded_for_review(): void
    {
        $this->start();
        $this->postJson(self::HOOK, $this->payload(['amount' => 130000]))->assertOk();
        $this->assertDatabaseHas('thanh_toan', ['da_nhan' => 130000, 'can_doi_soat' => 'Nhận thừa tiền']);
        $this->assertDatabaseHas('don_hang', ['trang_thai_thanh_toan' => 'UNPAID']);
        $this->handler->append($this->remote('PAID', [$this->tx(130000)]));
        $this->getJson(self::URL)->assertJsonPath('review', true)->assertJsonPath('checkoutUrl', null);
    }

    public function test_timeout_then_recovery_by_code_and_polling_without_webhook(): void
    {
        $this->handler->append(new ConnectionException('timeout'));
        $this->assertFalse($this->payments->start($this->order)['synced']);
        $this->handler->append($this->remote('PENDING'), $this->remote('PAID', [$this->tx()]));
        $this->getJson(self::URL.'?status=PAID')->assertJsonPath('status', 'PENDING')->assertJsonPath('checkoutUrl', self::CHECKOUT);
        $this->getJson(self::URL)->assertJsonPath('status', 'PAID')->assertDontSee('accountNumber');
        $this->postJson(self::HOOK, $this->payload())->assertOk();
        $this->assertDatabaseCount('giao_dich_thanh_toan', 1);
    }

    public function test_cancel_and_retry_only_after_rechecking_old_link(): void
    {
        $this->start();
        $this->handler->append($this->remote('PENDING'), $this->remote('CANCELLED'), $this->remote('CANCELLED'),
            fn () => $this->creation('next'));
        $this->postJson(self::URL.'/huy', ['id' => 1])->assertOk()->assertJsonPath('status', 'CANCELLED');
        $this->postJson(self::URL.'/thu-lai', ['id' => 1, 'amount' => 1])->assertOk()
            ->assertJsonPath('amount', 120000)->assertJsonPath('checkoutUrl', 'https://pay.payos.vn/web/next');
        $this->postJson(self::URL.'/thu-lai', ['id' => 1])->assertConflict();
        $this->assertDatabaseCount('thanh_toan', 2);
        $this->assertDatabaseCount('don_hang', 1);
    }

    public function test_expired_late_payment_is_not_lost_or_retried(): void
    {
        $this->start();
        $this->handler->append($this->remote('EXPIRED'));
        $this->getJson(self::URL)->assertJsonPath('status', 'EXPIRED')->assertJsonPath('canRetry', true);
        $this->postJson(self::HOOK, $this->payload())->assertOk();
        $this->getJson(self::URL)->assertJsonPath('review', true)->assertJsonPath('canRetry', false);
        $this->assertDatabaseHas('thanh_toan', ['trang_thai' => 'EXPIRED', 'da_nhan' => 120000]);
    }

    public function test_old_link_receipt_after_retry_blocks_a_second_confirmation(): void
    {
        $this->start();
        $late = $this->payload();
        $this->handler->append($this->remote('EXPIRED'), $this->remote('EXPIRED'), fn () => $this->creation('new'));
        $this->getJson(self::URL)->assertJsonPath('status', 'EXPIRED');
        $this->postJson(self::URL.'/thu-lai', ['id' => 1])->assertJsonPath('id', 2);
        $this->postJson(self::HOOK, $late)->assertOk();
        $this->postJson(self::HOOK, $this->payload(['paymentLinkId' => 'new', 'reference' => 'TX2']))->assertOk();
        $this->assertDatabaseCount('giao_dich_thanh_toan', 2);
        $this->assertDatabaseMissing('thanh_toan', ['trang_thai' => 'PAID']);
        $this->assertDatabaseHas('don_hang', ['trang_thai_thanh_toan' => 'UNPAID']);
    }

    public function test_unreachable_provider_cannot_enable_retry_on_expiry(): void
    {
        $this->start();
        $this->travel(16)->minutes();
        $this->handler->append(new ConnectionException('timeout'));
        $this->getJson(self::URL)->assertJsonPath('synced', false)->assertJsonPath('expired', true)
            ->assertJsonPath('canRetry', false)->assertJsonPath('checkoutUrl', null)->assertDontSee('timeout');
    }

    public function test_bad_api_signature_and_failed_link(): void
    {
        $this->start();
        $this->handler->append(new Response(200, [], json_encode(['code' => '00', 'signature' => 'bad',
            'data' => ['status' => 'PAID', 'amountPaid' => 120000]])), $this->remote('FAILED'));
        $this->getJson(self::URL)->assertJsonPath('status', 'PENDING')->assertJsonPath('synced', false);
        $this->getJson(self::URL)->assertJsonPath('status', 'FAILED')->assertJsonPath('canRetry', true);
        $this->assertDatabaseHas('don_hang', ['trang_thai_thanh_toan' => 'FAILED']);
    }

    public function test_processing_does_not_offer_a_second_qr_or_cancellation(): void
    {
        $this->start();
        $this->handler->append($this->remote('PROCESSING'));
        $this->getJson(self::URL)->assertJsonPath('canRetry', false)->assertJsonPath('checkoutUrl', null)
            ->assertJsonPath('canCancel', false);
    }

    public function test_webhook_races_the_missing_create_response(): void
    {
        $this->handler->append(new ConnectionException('timeout'), $this->remote('PENDING'));
        $this->payments->start($this->order);
        $this->postJson(self::HOOK, $this->payload())->assertOk();
        $this->assertDatabaseHas('thanh_toan', ['payment_link_id' => self::LINK, 'trang_thai' => 'PAID']);
    }

    public function test_cancelled_order_is_never_reopened_by_a_late_transfer(): void
    {
        $this->start();
        DB::table('don_hang')->update(['trang_thai' => 'CANCELLED']);
        $this->postJson(self::HOOK, $this->payload())->assertOk();
        $this->assertDatabaseHas('don_hang', ['trang_thai' => 'CANCELLED', 'trang_thai_thanh_toan' => 'UNPAID']);
        $this->assertDatabaseCount('giao_dich_thanh_toan', 1);
    }

    public function test_paid_without_transaction_details_waits_for_reconciliation(): void
    {
        $this->start();
        $this->handler->append($this->remote('PAID', [], 120000), $this->remote('PAID', [$this->tx()]));
        $this->getJson(self::URL)->assertJsonPath('review', true)->assertJsonPath('status', 'PENDING');
        $this->artisan('payos:sync')->assertSuccessful();
        $this->assertDatabaseHas('thanh_toan', ['trang_thai' => 'PAID', 'da_nhan' => 120000]);
    }
}
