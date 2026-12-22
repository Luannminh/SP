<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class GhnShipping
{
    private const UNAVAILABLE = 'Chưa thể lấy thông tin giao hàng từ GHN. Vui lòng thử lại.';

    public function enabled(): bool
    {
        return config('services.ghn.enabled');
    }

    public function areas(?int $province = null): array
    {
        abort_unless($this->enabled(), 404);
        $environment = config('services.ghn.sandbox') ? 'dev' : 'live';

        return Cache::remember("ghn.$environment.areas.$province", 86400, function () use ($province) {
            $path = $province ? 'ward/all-by-province-id' : 'province/all';
            $params = $province ? ['province_id' => $province] : [];
            $rows = $this->request('GET', 'v3/master-data/'.$path, $params + ['limit' => 200]);
            $areas = [];
            foreach ($rows as $row) {
                if (isset($row['_id'], $row['name']) && ($row['status'] ?? 1) == 1) {
                    $areas[$row['_id']] = $row['name'];
                }
            }
            abort_if(empty($areas), 503, self::UNAVAILABLE);

            return $areas;
        });
    }

    public function areaNames(int $provinceId, int $wardId): array
    {
        $province = $this->areas()[$provinceId] ?? null;
        $ward = $province ? ($this->areas($provinceId)[$wardId] ?? null) : null;
        if (! $ward) {
            throw ValidationException::withMessages(['ward_id' => 'Vui lòng chọn lại tỉnh/thành và phường/xã.']);
        }

        return ['tinh_thanh' => $province, 'phuong_xa' => $ward];
    }

    public function weight(Collection $lines): int
    {
        return (int) ceil($lines->sum(function ($line) {
            $grams = $line['weight_grams'] ?: config('services.ghn.unit_weight');
            if ($grams <= 0) {
                throw ValidationException::withMessages(['items' => 'Chưa có khối lượng vận chuyển cho '.$line['name'].'. Vui lòng liên hệ cửa hàng.']);
            }

            return $grams * $line['factor'] * $line['quantity'];
        }));
    }

    public function fee(string $address, int $ward, int $weight): int
    {
        $payload = [
            'is_new_to_address' => true,
            'to_ward_id_v2' => $ward,
            'to_address_v2' => $address,
            'service_type_id' => $weight < 20000 ? 2 : 5,
            'weight' => $weight,
        ];
        if ($weight >= 20000) {
            $payload['items'] = [['name' => 'Kiện hàng', 'quantity' => 1, 'weight' => $weight]];
        }
        $fee = $this->request('POST', 'v2/shipping-order/fee', $payload)['total'] ?? null;
        abort_unless(is_int($fee) && $fee >= 0, 503, self::UNAVAILABLE);

        return $fee;
    }

    private function request(string $method, string $path, array $data): array
    {
        $config = config('services.ghn');
        abort_unless(filled($config['token']) && $config['shop_id'] > 0, 503, 'Cửa hàng chưa cấu hình đầy đủ GHN.');
        $prefix = $config['sandbox'] ? 'dev-' : '';
        $url = "https://{$prefix}online-gateway.ghn.vn/shiip/public-api/$path";
        $client = Http::acceptJson()->withoutRedirecting()->connectTimeout(3)->timeout(8)
            ->withHeaders(['Token' => $config['token'], 'ShopId' => (string) $config['shop_id']]);
        try {
            $response = $method === 'GET' ? $client->get($url, $data) : $client->post($url, $data);
        } catch (ConnectionException) {
            abort(503, self::UNAVAILABLE);
        }
        // Shop configuration failures cannot be fixed by changing the recipient's address.
        if ($response->json('code_message') === 'SHOP_INFO_ERROR') {
            abort(503, 'Cửa hàng cần cập nhật địa chỉ lấy hàng trên GHN trước khi có thể báo phí.');
        }
        if (in_array($response->status(), [401, 403], true) || $response->json('code_message') === 'CLIENT_NOT_OWNER_OF_SHOP') {
            abort(503, 'Cửa hàng chưa kết nối được với tài khoản GHN. Vui lòng liên hệ cửa hàng.');
        }
        if ($response->status() === 400 && $method === 'POST') {
            throw ValidationException::withMessages(['address' => 'GHN chưa báo được phí cho địa chỉ và kiện hàng này. Vui lòng kiểm tra địa chỉ hoặc liên hệ cửa hàng.']);
        }
        abort_unless($response->successful() && $response->json('code') === 200 && is_array($response->json('data')), 503, self::UNAVAILABLE);

        return $response->json('data');
    }
}
