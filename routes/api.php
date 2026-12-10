<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProductCatalogController;
use App\Http\Controllers\Api\ProductController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::get('/health', function () {
    return response()->json([
        'status' => true,
        'message' => 'API is running'
    ]);
});

Route::get('/san-pham', [ProductCatalogController::class, 'index']);
Route::get('/san-pham/{productId}', [ProductCatalogController::class, 'show'])->whereNumber('productId');
Route::apiResource('products', ProductController::class);
