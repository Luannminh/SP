<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class StoreOtp
{
    public function issue(Request $request, string $purpose, ?string $phone): array
    {
        $this->ensureSimulationAvailable($request);

        $key = 'store.otp.'.$purpose;
        $previous = $request->session()->get($key);
        abort_if(($previous['retry_at'] ?? 0) > time(), 429, 'Vui lòng đợi 30 giây trước khi gửi lại mã.');
        $code = (string) random_int(100000, 999999);
        $request->session()->put($key, [
            'phone' => $phone,
            'hash' => hash_hmac('sha256', $purpose.'|'.$phone.'|'.$code, config('app.key')),
            'expires_at' => time() + 300,
            'retry_at' => time() + 30,
            'attempts' => 0,
        ]);

        return ['expires_in' => 300, 'demo_code' => $code];
    }

    public function verify(Request $request, string $purpose, string $phone, ?string $code): void
    {
        $this->ensureSimulationAvailable($request);

        $key = 'store.otp.'.$purpose;
        $session = $request->session();
        $challenge = $session->get($key);
        if ($challenge && $challenge['phone'] === $phone && $challenge['expires_at'] >= time() && $challenge['attempts'] < 5) {
            $hash = hash_hmac('sha256', $purpose.'|'.$phone.'|'.$code, config('app.key'));
            if (hash_equals($challenge['hash'], $hash)) {
                return;
            }

            $session->put($key.'.attempts', $challenge['attempts'] + 1);
        }

        throw ValidationException::withMessages(['otp' => 'Mã OTP không hợp lệ hoặc đã hết hạn.']);
    }

    public function forget(Request $request, string $purpose): void
    {
        $request->session()->forget('store.otp.'.$purpose);
    }

    private function ensureSimulationAvailable(Request $request): void
    {
        abort_unless(
            app()->environment('local') && in_array($request->ip(), ['127.0.0.1', '::1'], true),
            503,
            'Dịch vụ gửi OTP chưa được cấu hình.'
        );
    }
}
