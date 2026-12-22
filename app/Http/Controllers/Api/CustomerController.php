<?php

namespace App\Http\Controllers\Api;

use App\Services\DeliveryAddress;
use App\Services\StoreCart;
use App\Services\StoreOtp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CustomerController
{
    public const PHONE_RULE = 'regex:/^0[0-9]{9}$/';

    public function __construct(private DeliveryAddress $addresses) {}

    public function sendCode(Request $request, StoreOtp $otp)
    {
        $data = $request->validate(['phone' => ['required', self::PHONE_RULE]]);

        return response()->json($otp->issue($request, 'login', $data['phone']))->header('Cache-Control', 'no-store');
    }

    public function login(Request $request, StoreOtp $otp, StoreCart $cart): array
    {
        $data = $request->validate([
            'phone' => ['required', self::PHONE_RULE],
            'otp' => 'required|digits:6',
            'name' => 'nullable|string|max:255',
        ]);
        $otp->verify($request, 'login', $data['phone'], $data['otp']);

        $customer = DB::transaction(function () use ($data, $cart, $request) {
            $customers = DB::table('khach_hang')->where('so_dien_thoai', $data['phone']);
            $customer = $customers->lockForUpdate()->first();
            if ($customer === null) {
                if (empty($data['name'])) {
                    throw ValidationException::withMessages(['name' => 'Nhập họ tên để tạo tài khoản.']);
                }
                DB::table('khach_hang')->insertOrIgnore(['so_dien_thoai' => $data['phone'], 'ho_ten' => $data['name']]);
                $customer = $customers->first();
            }
            abort_unless($customer->dang_hoat_dong, 403, 'Tài khoản đã ngừng hoạt động.');

            $guest = $cart->storedItems($request, null);
            if ($guest->isNotEmpty()) {
                $cartId = $cart->cartId($customer->id);
                $existing = $cart->storedItems($request, $customer, $cartId);
                foreach ($cart->present($guest) as $key => $item) {
                    $saved = $existing[$key]['quantity'] ?? 0;
                    $quantity = min($saved + $item['quantity'], $item['stock']);
                    if ($quantity > $saved) {
                        $cart->write($request, $customer, $cartId, [
                            'variant_id' => $item['variant_id'], 'unit' => $item['unit'], 'quantity' => $quantity,
                        ]);
                    }
                }
            }

            return $customer;
        });
        $otp->forget($request, 'login');
        $otp->forget($request, 'checkout');
        $request->session()->forget('store.cart');
        $request->session()->regenerate(true);
        $request->session()->put('store.customer_id', $customer->id);

        return ['customer' => $cart->customer($request)];
    }

    public function logout(Request $request)
    {
        $request->session()->forget('store');
        $request->session()->regenerate(true);

        return response()->noContent();
    }

    public function profile(Request $request, StoreCart $cart): array
    {
        $customer = $this->requireCustomer($request, $cart);

        return [
            'customer' => $customer,
            'ghn' => config('services.ghn.enabled'),
            'addresses' => DB::table('dia_chi_khach_hang')->where('id_khach_hang', $customer->id)
                ->orderByDesc('la_mac_dinh')->orderBy('id')
                ->get(['id', 'ten_nguoi_nhan', 'so_dien_thoai', 'dia_chi', 'la_mac_dinh',
                    'ghn_province_id', 'ghn_ward_id', 'tinh_thanh', 'phuong_xa']),
        ];
    }

    public function updateProfile(Request $request, StoreCart $cart): array
    {
        $customer = $this->requireCustomer($request, $cart);
        $data = $request->validate([
            'ho_ten' => 'required|string|max:255',
            'email' => ['nullable', 'email', 'max:255', Rule::unique('khach_hang')->ignore($customer->id)],
        ]);
        DB::table('khach_hang')->where('id', $customer->id)->update($data + ['ngay_cap_nhat' => now()]);

        return $this->profile($request, $cart);
    }

    public function address(Request $request, StoreCart $cart, ?string $id = null): array
    {
        $customer = $this->requireCustomer($request, $cart);
        if ($id !== null) {
            abort_unless(filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]), 404);
        }
        $entry = null;
        if (! $request->isMethod('DELETE')) {
            $data = $request->validate($this->addresses->rules(book: true) + [
                'ten_nguoi_nhan' => 'required|string|max:255',
                'so_dien_thoai' => ['required', self::PHONE_RULE],
                'la_mac_dinh' => 'required|boolean',
            ]);
            $entry = $this->addresses->resolve($data) + [
                'ten_nguoi_nhan' => $data['ten_nguoi_nhan'],
                'so_dien_thoai' => $data['so_dien_thoai'],
                'la_mac_dinh' => $data['la_mac_dinh'],
            ];
        }
        DB::transaction(fn () => $this->addresses->write($customer->id, $id, $entry));

        return $this->profile($request, $cart);
    }

    private function requireCustomer(Request $request, StoreCart $cart): object
    {
        return $cart->customer($request) ?? abort(401, 'Vui lòng đăng nhập.');
    }
}
