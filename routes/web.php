<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Trang giao diện (SPA React)
|--------------------------------------------------------------------------
| Các trang phía khách được render bởi resources/views/app.jsx thông qua
| resources/views/app.blade.php; React Router lo phần chuyển trang bên trong.
*/

Route::view('/', 'app');
Route::view('/san-pham', 'app');
Route::view('/san-pham/{productId}', 'app');
Route::view('/gio-hang', 'app');
