<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProductController;

// Test API endpoint
Route::get('/pivo-status', function () {
    return response()->json([
        'message' => 'PIVO API routing is working',
    ]);
});

// Product Catalogue API
Route::get('/products', [ProductController::class, 'index']);
