<?php

use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\ManagerOverviewController;
use Illuminate\Support\Facades\Route;

// This file is INCLUDED from routes/api.php, so the /api prefix is supplied by Laravel.
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/manager/overview', [ManagerOverviewController::class, 'index']);
    Route::get('/admin/roles', [AdminUserController::class, 'roles']);
    Route::get('/admin/users', [AdminUserController::class, 'index']);
    Route::post('/admin/users', [AdminUserController::class, 'store']);
    Route::put('/admin/users/{id}', [AdminUserController::class, 'update'])->whereNumber('id');
    Route::delete('/admin/users/{id}', [AdminUserController::class, 'destroy'])->whereNumber('id');
});
