<?php

use App\Http\Controllers\Api\Admin\AuthenticationController;
use App\Http\Controllers\Api\Admin\CatalogController;
use App\Http\Controllers\Api\Admin\CatalogResource;
use App\Http\Controllers\Api\Admin\InventoryController;
use App\Http\Controllers\Api\Admin\InvoiceController;
use App\Http\Controllers\Api\Admin\OrderController;
use App\Http\Controllers\Api\Admin\ProductImageController;
use App\Http\Controllers\Api\Admin\VoucherController;
use App\Http\Controllers\Api\BannerController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProductCatalogController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Middleware\RequireAdministrator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::get('/health', function () {
    return response()->json([
        'status' => true,
        'message' => 'API is running',
    ]);
});

Route::post('payments/webhook', [PaymentController::class, 'webhook'])->middleware('throttle:180,1,payos-webhook-');

Route::get('/banner', [BannerController::class, 'storefront']);
Route::get('/san-pham', [ProductCatalogController::class, 'index']);
Route::get('/san-pham/{productId}', [ProductCatalogController::class, 'show'])->whereNumber('productId');
Route::get('/san-pham/{productId}/danh-gia', [ProductCatalogController::class, 'reviews'])->whereNumber('productId');
Route::apiResource('products', ProductController::class);

Route::prefix('admin')->group(function () {
    Route::post('login', [AuthenticationController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware(RequireAdministrator::class)->group(function () {
        Route::get('me', [AuthenticationController::class, 'me']);
        Route::post('logout', [AuthenticationController::class, 'logout']);

        Route::prefix('banner')->controller(BannerController::class)->group(function () {
            Route::get('/', 'index');
            Route::post('/', 'save');
            Route::patch('thu-tu', 'reorder');
            Route::patch('{id}', 'save')->whereNumber('id');
            Route::delete('{id}', 'destroy')->whereNumber('id');
        });

        Route::prefix('khuyen-mai')->controller(VoucherController::class)->group(function () {
            Route::get('/', 'index');
            Route::post('/', 'store');
            Route::get('{id}', 'show')->whereNumber('id');
            Route::patch('{id}', 'update')->whereNumber('id');
            Route::patch('{id}/trang-thai', 'status')->whereNumber('id');
            Route::delete('{id}', 'destroy')->whereNumber('id');
        });

        Route::prefix('lo-hang')->controller(InventoryController::class)->group(function () {
            Route::get('/', 'index');
            Route::post('/', 'store');
            Route::get('{id}', 'show')->whereNumber('id');
            Route::patch('{id}', 'update')->whereNumber('id');
            Route::post('{id}/dieu-chinh', 'adjust')->whereNumber('id');
        });
        Route::prefix('don-hang')->controller(OrderController::class)->group(function () {
            Route::get('/', 'index');
            Route::get('{id}', 'show')->whereNumber('id');
            Route::patch('{id}/trang-thai', 'transition')->whereNumber('id');
            Route::post('{id}/thu-cod', 'markPaid')->whereNumber('id');
        });
        Route::prefix('hoa-don')->controller(InvoiceController::class)->group(function () {
            Route::get('/', 'index');
            Route::post('/', 'store');
            Route::get('{id}', 'show')->whereNumber('id');
            Route::patch('{id}', 'update')->whereNumber('id');
            Route::post('{id}/phat-hanh', 'issue')->whereNumber('id');
            Route::post('{id}/huy', 'cancel')->whereNumber('id');
        });

        Route::post('san-pham/{id}/tai-anh', [ProductImageController::class, 'upload'])->whereNumber('id');
        Route::patch('san-pham/{id}/thu-tu-anh', [ProductImageController::class, 'reorder'])->whereNumber('id');

        Route::prefix('{resource}')
            ->where(['resource' => implode('|', array_column(CatalogResource::cases(), 'value'))])
            ->controller(CatalogController::class)
            ->group(function () {
                Route::get('/', 'index');
                Route::post('/', 'store');
                Route::get('{id}', 'show')->whereNumber('id');
                Route::match(['put', 'patch'], '{id}', 'update')->whereNumber('id');
                Route::delete('{id}', 'destroy')->whereNumber('id');
            });
    });
});
