<?php

namespace App\Http\Controllers\Api;

use App\Services\PaymentService;
use App\Services\PayOSGateway;
use App\Services\StoreCart;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use PayOS\Exceptions\WebhookException;

class PaymentController
{
    public function __construct(private PaymentService $payments, private StoreCart $cart) {}

    public function status(Request $request, string $code): JsonResponse
    {
        return $this->result($this->payments->status($this->order($request, $code)));
    }

    public function retry(Request $request, string $code): JsonResponse
    {
        $order = $this->order($request, $code);
        $data = $request->validate(['id' => 'required|integer|min:1']);

        return $this->result($this->payments->retry($order, $data['id']));
    }

    public function cancel(Request $request, string $code): JsonResponse
    {
        $order = $this->order($request, $code);
        $data = $request->validate(['id' => 'required|integer|min:1']);

        return $this->result($this->payments->cancel($order, $data['id']));
    }

    public function webhook(Request $request, PayOSGateway $gateway): JsonResponse
    {
        abort_unless($request->isJson() && strlen($request->getContent()) <= 65536, 400, 'Dữ liệu không hợp lệ.');
        // Verify raw JSON, before Laravel trims strings or replaces empty strings with null.
        $payload = json_decode($request->getContent(), true, 16);
        abort_unless(is_array($payload), 400, 'Dữ liệu không hợp lệ.');
        try {
            $data = $gateway->verify($payload);
        } catch (WebhookException) {
            Log::notice('Webhook payOS không hợp lệ.');

            return response()->json(['success' => false], 400);
        }
        if (($payload['success'] ?? null) === true && ($payload['code'] ?? null) === '00' && $data['code'] === '00') {
            $this->payments->webhook($data);
        }

        return response()->json(['success' => true]);
    }

    private function order(Request $request, string $code): object
    {
        $order = $this->cart->ownedOrder($request, $code);
        abort_unless($order->phuong_thuc_thanh_toan === 'PAYOS', 409, 'Đơn không thanh toán qua payOS.');

        return $order;
    }

    private function result(array $payment): JsonResponse
    {
        return response()->json($payment)->header('Cache-Control', 'no-store');
    }
}
