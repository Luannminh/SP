<?php

use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\CustomerVoucherController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ShoppingController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

// Serve storefront uploads on installations without a public/storage symlink.
Route::get('/storage/{folder}/{file}', function (string $folder, string $file) {
    $disk = Storage::disk('public');
    $path = $folder.'/'.$file;
    abort_unless($disk->exists($path), 404);

    return $disk->response($path, headers: [
        'X-Content-Type-Options' => 'nosniff',
        'Cache-Control' => 'public, max-age=31536000, immutable',
    ]);
})->whereIn('folder', ['products', 'banners'])->where('file', '[a-zA-Z0-9]{40}\.(jpg|jpeg|png|webp)');

Route::view('/', 'app');
Route::view('/san-pham', 'app');
Route::view('/gio-hang', 'app');
Route::view('/dat-hang', 'app');
Route::view('/tra-cuu-don', 'app');
Route::view('/thanh-toan/{code}', 'app')->where('code', 'DH[A-F0-9]{24}');
Route::view('/dang-nhap', 'app');
Route::view('/tai-khoan', 'app');
Route::view('/don-hang/{code}', 'app');
Route::view('/dat-hang/thanh-cong/{code}', 'app');
Route::view('/admin/{page?}', 'app')->where('page', 'dang-nhap|danh-muc|san-pham|bien-the|hinh-anh|lo-hang|don-hang|hoa-don|khuyen-mai|banner');
Route::get('/san-pham/{slug}', function (string $slug) {
    $exists = DB::table('san_pham')
        ->where('duong_dan', $slug)
        ->where('dang_hoat_dong', true)
        ->exists();

    return response()->view('app', status: $exists ? 200 : 404);
});

Route::prefix('api/cua-hang')->group(function () {
    Route::get('gio-hang', [ShoppingController::class, 'show'])->block();
    Route::match(['post', 'patch', 'delete'], 'gio-hang', [ShoppingController::class, 'change'])->block();
    Route::post('dang-nhap/otp', [CustomerController::class, 'sendCode'])->middleware('throttle:5,1,shop-login-otp-')->block();
    Route::post('dang-nhap', [CustomerController::class, 'login'])->middleware('throttle:12,1,shop-login-')->block();
    Route::post('dang-xuat', [CustomerController::class, 'logout'])->block();
    Route::get('tai-khoan', [CustomerController::class, 'profile'])->block();
    Route::patch('tai-khoan', [CustomerController::class, 'updateProfile'])->block();
    Route::get('voucher', [CustomerVoucherController::class, 'index'])->block();
    Route::post('voucher', [CustomerVoucherController::class, 'store'])->middleware('throttle:30,1,shop-voucher-')->block();
    Route::delete('voucher/{id}', [CustomerVoucherController::class, 'destroy'])->whereNumber('id')->block();
    Route::post('dia-chi', [CustomerController::class, 'address'])->block();
    Route::match(['patch', 'delete'], 'dia-chi/{id}', [CustomerController::class, 'address'])->whereNumber('id')->block();
    Route::get('dat-hang/khu-vuc', [CheckoutController::class, 'areas'])->middleware('throttle:60,1,shop-areas-');
    Route::post('dat-hang/bao-gia', [CheckoutController::class, 'quote'])->middleware('throttle:30,1,shop-quote-')->block();
    Route::post('khuyen-mai/kiem-tra', [CheckoutController::class, 'checkVoucher'])->middleware('throttle:30,1,shop-quote-')->block();
    Route::post('dat-hang/otp', [CheckoutController::class, 'sendCode'])->middleware('throttle:5,1,shop-checkout-otp-')->block();
    Route::post('dat-hang/tra-cuu', [CheckoutController::class, 'recover'])->middleware('throttle:15,1,shop-recover-')->block();
    Route::post('dat-hang', [CheckoutController::class, 'place'])->middleware('throttle:15,1,shop-checkout-')->block(60, 30);
    Route::prefix('thanh-toan/{code}')->where(['code' => 'DH[A-F0-9]{24}'])->controller(PaymentController::class)->group(function () {
        Route::get('/', 'status')->middleware('throttle:30,1,payment-status-')->block(30, 20);
        Route::post('huy', 'cancel')->middleware('throttle:6,1,payment-action-')->block(30, 20);
        Route::post('thu-lai', 'retry')->middleware('throttle:6,1,payment-action-')->block(30, 20);
    });
    Route::post('tra-cuu-don-hang/otp', [CheckoutController::class, 'sendLookupCode'])->middleware('throttle:5,1,shop-order-lookup-otp-')->block();
    Route::post('tra-cuu-don-hang/xac-minh', [CheckoutController::class, 'verifyLookupCode'])->middleware('throttle:12,1,shop-order-lookup-verify-')->block();
    Route::get('tra-cuu-don-hang', [CheckoutController::class, 'lookupOrders'])->block();
    Route::get('don-hang', [CheckoutController::class, 'index'])->block();
    Route::get('don-hang/{code}', [CheckoutController::class, 'show'])->where('code', '[A-Za-z0-9_-]+')->block();
    Route::post('don-hang/{code}/huy', [CheckoutController::class, 'cancel'])->where('code', '[A-Za-z0-9_-]+')
        ->middleware('throttle:6,1,shop-order-cancel-')->block(60, 30);
});
