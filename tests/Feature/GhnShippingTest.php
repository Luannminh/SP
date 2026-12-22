<?php

namespace Tests\Feature;

use App\Services\GhnShipping;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class GhnShippingTest extends TestCase
{
    public function test_carton_weight_and_missing_weight(): void
    {
        config(['services.ghn.unit_weight' => 0]);
        $shipping = new GhnShipping;
        $lines = collect([['weight_grams' => 100.25, 'factor' => 12, 'quantity' => 2]]);
        $this->assertSame(2406, $shipping->weight($lines));
        $lines->push(['name' => 'Hũ', 'weight_grams' => 0, 'factor' => 1, 'quantity' => 2]);
        config(['services.ghn.unit_weight' => 120]);
        $this->assertSame(2646, $shipping->weight($lines));
        config(['services.ghn.unit_weight' => 0]);
        $this->expectException(ValidationException::class);
        $shipping->weight($lines);
    }

    public function test_missing_pickup_address_is_not_a_recipient_validation_error(): void
    {
        config(['services.ghn.token' => 'test', 'services.ghn.shop_id' => 9]);
        Http::fake(['*' => Http::response(['code' => 400, 'code_message' => 'SHOP_INFO_ERROR'], 400)]);
        $this->expectException(HttpException::class);
        $this->expectExceptionMessage('địa chỉ lấy hàng');
        (new GhnShipping)->fee('Test', 20, 500);
    }

    public function test_invalid_token_is_reported_without_disclosing_ghn_response(): void
    {
        config(['services.ghn.enabled' => true, 'services.ghn.token' => 'test', 'services.ghn.shop_id' => 9]);
        Http::fake(['*' => Http::response(['code' => 401, 'message' => 'private details'], 401)]);
        $this->getJson('/api/cua-hang/dat-hang/khu-vuc')->assertStatus(503)
            ->assertJsonPath('message', 'Cửa hàng chưa kết nối được với tài khoản GHN. Vui lòng liên hệ cửa hàng.')
            ->assertDontSee('private details');
    }

    public function test_malformed_fee_never_becomes_free_shipping(): void
    {
        config(['services.ghn.token' => 'test', 'services.ghn.shop_id' => 9]);
        Http::fake(['*' => Http::response(['code' => 200, 'data' => []])]);
        $this->expectException(HttpException::class);
        (new GhnShipping)->fee('Test', 20, 20000);
    }
}
