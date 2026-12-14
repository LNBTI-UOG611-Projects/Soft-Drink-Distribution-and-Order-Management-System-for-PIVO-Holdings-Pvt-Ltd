<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ShopOrderController;
use App\Http\Controllers\Api\ShopOwnerDataController;

// Existing API status endpoint
Route::get('/pivo-status', function () {
    return response()->json([
        'message' => 'PIVO API routing is working',
    ]);
});

// Existing public Product Catalogue API
Route::get('/products', [
    ProductController::class,
    'index'
]);

// Shop Owner APIs - authenticated users only
        Route::middleware(
            app()->environment('local') && config('database.default') === 'sqlite'
                ? ['web', 'auth:web']
                : ['auth']
        )
            ->prefix('shop-owner')
            ->group(function () {

        // Order history
        Route::get('/orders', [
            ShopOrderController::class,
            'index'
        ]);

        // Create order
        Route::post('/orders', [
            ShopOrderController::class,
            'store'
        ]);

        // Authenticated Shop Owner dashboard data
        Route::get('/bootstrap', [
            ShopOwnerDataController::class,
            'index'
        ]);

        // View single order
        Route::get('/orders/{order}', [
            ShopOrderController::class,
            'show'
        ])->whereNumber('order');

        // Update pending order
        Route::patch('/orders/{order}', [
            ShopOrderController::class,
            'update'
        ])->whereNumber('order');

        // Cancel pending order
        Route::patch('/orders/{order}/cancel', [
            ShopOrderController::class,
            'cancel'
        ])->whereNumber('order');
    });
