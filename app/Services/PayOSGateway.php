<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use GuzzleHttp\Client;
use PayOS\Core\HTTPClient;
use PayOS\PayOS;

class PayOSGateway
{
    public function ready(): bool
    {
        $url = config('app.url');

        return filled(config('services.payos.client_id')) && filled(config('services.payos.api_key'))
            && filled(config('services.payos.checksum_key'))
            && filter_var($url, FILTER_VALIDATE_URL)
            && preg_match('~^https?://[^/?#@]+/?$~D', $url)
            && (! app()->isProduction() || str_starts_with($url, 'https://'));
    }

    private function client(): PayOS
    {
        abort_unless($this->ready(), 503, 'Cửa hàng chưa cấu hình đầy đủ payOS.');

        return new PayOS(
            clientId: config('services.payos.client_id'),
            apiKey: config('services.payos.api_key'),
            checksumKey: config('services.payos.checksum_key'),
            baseURL: 'https://api-merchant.payos.vn',
            maxRetries: 0,
            httpClient: $this->transport(),
        );
    }

    protected function transport(): HTTPClient
    {
        return new HTTPClient(new Client(['connect_timeout' => 3, 'timeout' => 8, 'allow_redirects' => false]));
    }

    public function create(object $payment, string $code): array
    {
        $url = rtrim(config('app.url'), '/').'/thanh-toan/'.rawurlencode($code);

        return $this->client()->paymentRequests->create([
            'orderCode' => (int) $payment->ma_thanh_toan,
            'amount' => (int) $payment->so_tien,
            'description' => 'DT'.substr($payment->ma_thanh_toan, -7),
            'returnUrl' => $url,
            'cancelUrl' => $url,
            'expiredAt' => CarbonImmutable::parse($payment->het_han_luc)->timestamp,
        ], ['asArray' => true]);
    }

    public function get(int $code): array
    {
        return $this->client()->paymentRequests->get($code, ['asArray' => true]);
    }

    public function cancel(int $code): array
    {
        return $this->client()->paymentRequests->cancel($code, 'Huy thanh toan', ['asArray' => true]);
    }

    public function verify(array $payload): array
    {
        return $this->client()->webhooks->verify($payload, ['asArray' => true]);
    }
}
