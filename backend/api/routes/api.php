<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ShopOrderController;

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
Route::middleware('auth')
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
