<?php

namespace App\Http\Controllers\Api;

use App\Services\DeliveryAddress;
use App\Services\GhnShipping;
use App\Services\OrderCancellationService;
use App\Services\PaymentService;
use App\Services\StoreCart;
use App\Services\StoreOtp;
use App\Services\VoucherService;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CheckoutController
{
    private const FREE_SHIPPING_THRESHOLD = 1_000_000;

    private const LOOKUP_OTP = 'order-lookup';

    private const LOOKUP_ACCESS_SECONDS = 900;

    public function __construct(
        private VoucherService $vouchers,
        private GhnShipping $ghn,
        private DeliveryAddress $addresses,
        private PaymentService $payments,
        private OrderCancellationService $cancellations,
    ) {}

    public function areas(Request $request): array
    {
        $data = $request->validate(['province_id' => 'sometimes|integer|min:1']);
        $province = $data['province_id'] ?? null;
        if ($province && ! isset($this->ghn->areas()[$province])) {
            throw ValidationException::withMessages(['province_id' => 'Tỉnh/thành không hợp lệ.']);
        }

        return ['areas' => $this->ghn->areas($province)];
    }

    public function checkVoucher(Request $request, StoreCart $cart): array
    {
        $request->validate(['ma_khuyen_mai' => 'required_without:ma_khuyen_mai_van_chuyen']);

        return $this->quote($request, $cart);
    }

    public function quote(Request $request, StoreCart $cart): array
    {
        $withAddress = $this->ghn->enabled() && $request->hasAny(['address', 'province_id', 'ward_id']);
        $data = $request->validate($this->selectionRules() + ($withAddress ? $this->addresses->rules() : []));
        $items = $this->selection($cart->storedItems($request, $cart->customer($request)), $data['items']);

        $lines = $cart->present($items);
        $summary = $this->summary($lines, $data['ma_khuyen_mai'] ?? null);
        $fee = null;
        if ($withAddress) {
            $cart->checkStock($lines);
            $address = $this->addresses->resolve($data);
            $fee = $this->ghn->fee($this->addresses->full($address), $address['ghn_ward_id'], $this->ghn->weight($lines));
        }
        $summary += $this->shippingSummary($summary['subtotal'], $fee, $data);
        unset($summary['id_khuyen_mai'], $summary['id_khuyen_mai_van_chuyen']);

        return $summary + [
            'items' => $lines->values(),
            'ghn' => $this->ghn->enabled(),
            'payos' => $this->payments->available(),
        ];
    }

    public function sendCode(Request $request, StoreOtp $otp, StoreCart $cart)
    {
        $data = $request->validate($this->deliveryRules() + $this->selectionRules());
        abort_if($cart->customer($request) !== null, 409, 'Phiên khách hàng đã được xác thực.');
        $items = $this->selection($cart->storedItems($request, null), $data['items']);
        $cart->checkStock($cart->present($items));

        $this->addresses->resolve($data);

        return response()->json($otp->issue($request, 'checkout', $data['phone']))->header('Cache-Control', 'no-store');
    }

    private function orderCode(Request $request, ?object $customer, string $requestId): string
    {
        $actor = $customer ? 'customer:'.$customer->id : 'guest:'.$request->session()->getId();

        return 'DH'.strtoupper(substr(hash_hmac('sha256', $actor.'|'.$requestId, config('app.key')), 0, 24));
    }

    public function recover(Request $request, StoreCart $cart): array
    {
        $data = $request->validate(['request_id' => 'required|uuid']);
        $code = $this->orderCode($request, $cart->customer($request), $data['request_id']);
        $order = $cart->ownedOrder($request, $code);

        return ['code' => $order->ma_don_hang, 'method' => $order->phuong_thuc_thanh_toan];
    }

    public function place(Request $request, StoreCart $cart, StoreOtp $otp)
    {
        $data = $request->validate($this->deliveryRules() + $this->selectionRules() + [
            'shipping' => $this->ghn->enabled() ? 'required|in:standard' : 'required|in:standard,express',
            'payment' => 'required|in:COD,PAYOS',
            'otp' => 'nullable|digits:6',
            'request_id' => 'required|uuid',
            'expected_total' => 'required|integer|min:0',
            'save_address' => 'sometimes|boolean',
            'make_default' => 'sometimes|boolean',
        ]);
        $customer = $cart->customer($request);
        $code = $this->orderCode($request, $customer, $data['request_id']);

        // Replays must also work after the cart was emptied.
        $order = DB::table('don_hang')->where('ma_don_hang', $code)->first($this->orderFields());
        abort_if(! $order && $data['payment'] === 'PAYOS' && ! $this->payments->available(),
            503, 'Thanh toán payOS tạm thời chưa khả dụng.');
        $order ??= $this->createOrder($request, $cart, $otp, $customer, $data, $code);
        abort_if($order->phuong_thuc_thanh_toan !== $data['payment'], 409, 'Đơn đã được tạo với phương thức khác.');

        if ($customer === null) {
            if (! $request->session()->has('store.orders.'.$code)) {
                $request->session()->put('store.cart', $cart->storedItems($request, null)->except($data['items'])->all());
                $request->session()->put('store.orders.'.$code, true);
            }
            $otp->forget($request, 'checkout');
        }

        $payment = $order->phuong_thuc_thanh_toan === 'PAYOS' ? $this->payments->start($order) : null;
        $order->can_cancel = $this->cancellations->canCancel($order);

        return response()->json(['order' => $order, 'payment' => $payment], 201)->header('Cache-Control', 'no-store');
    }

    private function createOrder(Request $request, StoreCart $cart, StoreOtp $otp, ?object $customer, array $data, string $code): object
    {
        // Keep network calls outside stock locks.
        $address = $this->addresses->resolve($data);
        $fullAddress = $this->addresses->full($address);
        $weight = $fee = null;
        if ($this->ghn->enabled()) {
            $items = $this->selection($cart->storedItems($request, $customer), $data['items']);
            $lines = $cart->present($items);
            $cart->checkStock($lines);
            $weight = $this->ghn->weight($lines);
            $fee = $this->ghn->fee($fullAddress, $address['ghn_ward_id'], $weight);
        }

        return DB::transaction(function () use (
            $request, $data, $cart, $otp, $customer, $code, $weight, $fee, $address, $fullAddress
        ) {
            $cartId = $customer ? $cart->cartId($customer->id) : null;
            $orders = DB::table('don_hang')->where('ma_don_hang', $code);
            // Another session may have placed the order while GHN was responding.
            if ($existing = $orders->first($this->orderFields())) {
                return $existing;
            }
            if ($customer === null) {
                $otp->verify($request, 'checkout', $data['phone'], $data['otp'] ?? null);
            }

            $stored = $this->selection($cart->storedItems($request, $customer, $cartId), $data['items']);
            $lines = $cart->present($stored, lock: true);
            $cart->checkStock($lines);
            $summary = $this->summary($lines, $data['ma_khuyen_mai'] ?? null, redeem: true);
            $summary += $this->shippingSummary($summary['subtotal'], $fee, $data, redeem: true);
            $shipping = $summary['shipping'][$data['shipping']] ?? null;
            if (($weight !== null && $this->ghn->weight($lines) !== $weight)
                || $shipping === null || (int) $data['expected_total'] !== $summary['discounted_subtotal'] + $shipping) {
                throw ValidationException::withMessages(['expected_total' => 'Giá hoặc phí giao hàng đã thay đổi. Vui lòng kiểm tra lại.']);
            }

            if ($customer && ($data['save_address'] ?? false)) {
                $this->addresses->write($customer->id, null, $address + [
                    'ten_nguoi_nhan' => $data['name'], 'so_dien_thoai' => $data['phone'],
                    'la_mac_dinh' => $data['make_default'] ?? false,
                ]);
            }
            $orderId = DB::table('don_hang')->insertGetId([
                'ma_don_hang' => $code,
                'id_khach_hang' => $customer?->id,
                'ten_khach_hang' => $data['name'],
                'sdt_khach_hang' => $data['phone'],
                'email_khach_hang' => $data['email'] ?? null,
                'dia_chi_giao_hang' => $fullAddress,
                'tinh_thanh' => $address['tinh_thanh'],
                'phuong_xa' => $address['phuong_xa'],
                'ghn_province_id' => $address['ghn_province_id'] ?? null,
                'ghn_ward_id' => $address['ghn_ward_id'] ?? null,
                'tien_hang' => $summary['subtotal'],
                'id_khuyen_mai' => $summary['id_khuyen_mai'],
                'ma_khuyen_mai' => $summary['ma_khuyen_mai'],
                'tien_giam_gia' => $summary['tien_giam_gia'],
                'id_khuyen_mai_van_chuyen' => $summary['id_khuyen_mai_van_chuyen'],
                'ma_khuyen_mai_van_chuyen' => $summary['ma_khuyen_mai_van_chuyen'],
                'tien_giam_van_chuyen' => $summary['shipping_discounts'][$data['shipping']],
                'phi_van_chuyen' => $shipping,
                'phuong_thuc_thanh_toan' => $data['payment'],
            ]);
            foreach ($lines->groupBy('variant_id') as $variantId => $group) {
                $quantity = $group->sum(fn ($line) => $line['quantity'] * $line['factor']);
                $this->allocateStock($orderId, $variantId, $quantity);
            }
            foreach ($lines as $line) {
                DB::table('chi_tiet_don_hang')->insert([
                    'id_don_hang' => $orderId, 'id_bien_the' => $line['variant_id'],
                    'ten_san_pham' => $line['name'], 'ten_bien_the' => $line['variant'],
                    'ma_sku' => $line['sku'], 'don_vi_tinh' => $line['label'],
                    'so_luong' => $line['quantity'], 'don_gia' => $line['price'],
                    'so_luong_quy_doi' => $line['factor'],
                ]);
            }
            DB::table('lich_su_trang_thai_don_hang')->insert(['id_don_hang' => $orderId, 'trang_thai' => 'PENDING']);
            if ($customer !== null) {
                foreach ($stored as $item) {
                    $cart->write($request, $customer, $cartId, array_replace($item, ['quantity' => 0]));
                }
            }

            $order = $orders->first($this->orderFields());
            if ($data['payment'] === 'PAYOS') {
                $this->payments->reserve($order);
            }

            return $order;
        }, 3);
    }

    public function index(Request $request, StoreCart $cart)
    {
        $customer = $cart->customer($request) ?? abort(401, 'Vui lòng đăng nhập.');

        $filters = $request->validate([
            'q' => 'nullable|string|max:255',
            'status' => 'nullable|in:processing,shipping,delivered,cancelled',
        ]);
        $orders = DB::table('don_hang')->where('id_khach_hang', $customer->id);
        $states = match ($filters['status'] ?? null) {
            'processing' => ['PENDING', 'CONFIRMED', 'PROCESSING'],
            'shipping' => ['SHIPPING'],
            'delivered' => ['DELIVERED'],
            'cancelled' => ['CANCELLED'],
            default => [],
        };
        if ($states !== []) {
            $orders->whereIn('trang_thai', $states);
        }
        if (filled($filters['q'] ?? null)) {
            $term = '%'.$filters['q'].'%';
            $orders->where(function (Builder $query) use ($term) {
                $query->whereLike('ma_don_hang', $term)->orWhereExists(function (Builder $line) use ($term) {
                    $line->selectRaw('1')->from('chi_tiet_don_hang')->whereColumn('id_don_hang', 'don_hang.id')
                        ->whereLike('ten_san_pham', $term);
                });
            });
        }

        $page = $orders->orderByDesc('id')->paginate(10, $this->orderFields())->withQueryString();
        $this->markCancellable($page->getCollection());

        return $page;
    }

    public function sendLookupCode(Request $request, StoreOtp $otp): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['nullable', 'required_without:code', 'prohibits:code', 'string', CustomerController::PHONE_RULE],
            'code' => ['nullable', 'required_without:phone', 'string', 'max:255', 'regex:/\A[A-Za-z0-9_-]+\z/'],
        ]);

        $code = $data['code'] ?? null;
        $orders = DB::table('don_hang')->whereNull('id_khach_hang');
        $phone = $code === null
            ? $orders->where('sdt_khach_hang', $data['phone'])->value('sdt_khach_hang')
            : $orders->where('ma_don_hang', $code)->value('sdt_khach_hang');

        // A lookup with no match gets the same challenge response and cannot grant access.
        $challenge = $otp->issue($request, self::LOOKUP_OTP, $phone);
        $request->session()->forget('store.order_lookup.access');
        $request->session()->put('store.order_lookup.challenge', ['phone' => $phone, 'code' => $code]);

        return response()->json($challenge)->header('Cache-Control', 'no-store');
    }

    public function verifyLookupCode(Request $request, StoreOtp $otp): JsonResponse
    {
        $data = $request->validate(['otp' => 'required|digits:6']);
        $challenge = $request->session()->get('store.order_lookup.challenge');
        if (! isset($challenge['phone'])) {
            throw ValidationException::withMessages(['otp' => 'Mã OTP không hợp lệ hoặc đã hết hạn.']);
        }

        $otp->verify($request, self::LOOKUP_OTP, $challenge['phone'], $data['otp']);
        $otp->forget($request, self::LOOKUP_OTP);
        $request->session()->forget('store.order_lookup.challenge');
        $request->session()->put('store.order_lookup.access', $challenge + [
            'expires_at' => time() + self::LOOKUP_ACCESS_SECONDS,
        ]);

        return response()->json(['expires_in' => self::LOOKUP_ACCESS_SECONDS])->header('Cache-Control', 'no-store');
    }

    public function lookupOrders(Request $request): JsonResponse
    {
        $access = $this->lookupAccess($request) ?? abort(401, 'Vui lòng xác minh OTP để tra cứu đơn hàng.');
        $orders = DB::table('don_hang')->whereNull('id_khach_hang')->where('sdt_khach_hang', $access['phone']);
        if ($access['code'] !== null) {
            $orders->where('ma_don_hang', $access['code']);
        }

        $page = $orders->orderByDesc('id')->paginate(10, $this->orderFields());
        $this->markCancellable($page->getCollection());

        return response()->json($page)->header('Cache-Control', 'no-store');
    }

    private function markCancellable(Collection $orders): void
    {
        $ids = $this->cancellations->cancellableIds($orders);
        foreach ($orders as $order) {
            $order->can_cancel = $ids->contains($order->id);
        }
    }

    private function accessibleOrder(Request $request, StoreCart $cart, string $code): Builder
    {
        $customer = $cart->customer($request);
        $sessionOrder = $request->session()->has('store.orders.'.$code);
        $access = $this->lookupAccess($request);
        $phone = $access && ($access['code'] === null || $access['code'] === $code) ? $access['phone'] : null;
        abort_unless($customer || $sessionOrder || $phone !== null, 404, 'Không tìm thấy đơn hàng.');

        return DB::table('don_hang')->where('ma_don_hang', $code)
            ->where(function (Builder $scope) use ($customer, $sessionOrder, $phone) {
                if ($customer) {
                    $scope->where('id_khach_hang', $customer->id);
                }
                if ($sessionOrder) {
                    $scope->orWhereNull('id_khach_hang');
                } elseif ($phone !== null) {
                    $scope->orWhere(fn (Builder $guest) => $guest->whereNull('id_khach_hang')->where('sdt_khach_hang', $phone));
                }
            });
    }

    public function cancel(Request $request, StoreCart $cart, string $code): JsonResponse
    {
        $data = $request->validate(['ly_do_huy' => 'required|string|max:1000']);
        $this->cancellations->cancel($this->accessibleOrder($request, $cart, $code), $data['ly_do_huy']);

        return $this->show($request, $cart, $code);
    }

    public function show(Request $request, StoreCart $cart, string $code): JsonResponse
    {
        $order = $this->accessibleOrder($request, $cart, $code)->first($this->orderFields())
            ?? abort(404, 'Không tìm thấy đơn hàng.');
        $order->can_cancel = $this->cancellations->canCancel($order);

        return response()->json([
            'order' => $order,
            'items' => DB::table('chi_tiet_don_hang')->where('id_don_hang', $order->id)
                ->orderBy('id')->get(['id', 'ten_san_pham', 'ten_bien_the', 'so_luong', 'don_gia', 'thanh_tien']),
            'history' => DB::table('lich_su_trang_thai_don_hang')->where('id_don_hang', $order->id)
                ->orderBy('id')->get(['id', 'trang_thai', 'ngay_tao'])->unique('trang_thai')->reverse()->values(),
        ])->header('Cache-Control', 'no-store');
    }

    private function lookupAccess(Request $request): ?array
    {
        $access = $request->session()->get('store.order_lookup.access');

        return ($access['expires_at'] ?? 0) > time() ? $access : null;
    }

    private function allocateStock(int $orderId, int $variantId, int $quantity): void
    {
        $variant = DB::table('bien_the_san_pham')->where('id', $variantId);
        $stock = (int) $variant->value('so_luong_ton');
        $lots = DB::table('lo_hang')->where('id_bien_the', $variantId)
            ->where('han_su_dung', '>=', today('Asia/Ho_Chi_Minh')->toDateString())->where('so_luong_con_lai', '>', 0)
            ->orderBy('han_su_dung')->orderBy('id')->lockForUpdate()->get(['id', 'so_luong_con_lai']);
        if ($quantity > min($stock, $lots->sum('so_luong_con_lai'))) {
            throw ValidationException::withMessages(['items' => 'Sản phẩm đã thay đổi tồn kho. Vui lòng kiểm tra lại giỏ hàng.']);
        }
        $remaining = $quantity;
        foreach ($lots as $lot) {
            $take = min($remaining, $lot->so_luong_con_lai);
            DB::table('lo_hang')->where('id', $lot->id)->decrement('so_luong_con_lai', $take, ['ngay_cap_nhat' => now()]);
            DB::table('giao_dich_kho')->insert([
                'id_bien_the' => $variantId, 'id_lo_hang' => $lot->id, 'id_don_hang' => $orderId,
                'loai_giao_dich' => 'EXPORT', 'so_luong_thay_doi' => -$take,
                'ton_truoc' => $stock, 'ton_sau' => $stock - $take,
                'ghi_chu' => 'Giữ tồn khi đặt hàng',
            ]);
            $stock -= $take;
            $remaining -= $take;
            if ($remaining === 0) {
                break;
            }
        }
        $variant->update(['so_luong_ton' => $stock, 'ngay_cap_nhat' => now()]);
    }

    private function selection(Collection $items, array $keys): Collection
    {
        $selected = $items->only($keys);
        if ($selected->count() !== count($keys)) {
            throw ValidationException::withMessages(['items' => 'Có sản phẩm đã bị thay đổi trong giỏ hàng.']);
        }

        return $selected;
    }

    private function summary(Collection $lines, ?string $code, bool $redeem = false): array
    {
        $subtotal = $lines->sum('subtotal');
        $voucher = $this->vouchers->calculate($code, $subtotal, $redeem);

        return $voucher + [
            'discounted_subtotal' => $subtotal - $voucher['tien_giam_gia'],
            'subtotal' => $subtotal,
        ];
    }

    private function selectionRules(): array
    {
        $code = 'nullable|string|max:50|regex:/^[a-zA-Z0-9_-]+$/D';

        return [
            'items' => 'required|array|min:1|max:100',
            'ma_khuyen_mai' => $code,
            'ma_khuyen_mai_van_chuyen' => $code,
            'items.*' => ['required', 'string', 'distinct', 'regex:/^[1-9][0-9]{0,18}:(LE|THUNG)$/'],
        ];
    }

    private function shippingSummary(int $subtotal, ?int $ghnFee, array $data, bool $redeem = false): array
    {
        $rates = match (true) {
            $this->ghn->enabled() && $ghnFee === null => [],
            $subtotal >= self::FREE_SHIPPING_THRESHOLD => ['standard' => 0],
            $ghnFee !== null => ['standard' => $ghnFee],
            default => ['standard' => 20000, 'express' => 30000],
        };

        return $this->vouchers->shipping($data['ma_khuyen_mai_van_chuyen'] ?? null, $subtotal, $rates,
            $redeem ? $data['shipping'] : null);
    }

    private function deliveryRules(): array
    {
        return $this->addresses->rules() + [
            'name' => 'required|string|max:255',
            'phone' => ['required', CustomerController::PHONE_RULE], 'email' => 'nullable|email|max:255',
        ];
    }

    private function orderFields(): array
    {
        return ['id', 'ma_don_hang', 'trang_thai', 'trang_thai_thanh_toan', 'phuong_thuc_thanh_toan',
            'tien_hang', 'ma_khuyen_mai', 'tien_giam_gia', 'phi_van_chuyen', 'ma_khuyen_mai_van_chuyen',
            'tien_giam_van_chuyen', 'tong_tien', 'ngay_tao', 'ngay_huy'];
    }
}
