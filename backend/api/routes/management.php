<?php

use App\Http\Controllers\Api\AdminAuditController;
use App\Http\Controllers\Api\AdminPermissionsController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\ManagerOverviewController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\SystemSettingsController;

// Included by routes/api.php only after Keshan's authentication integration.
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/manager/overview', [ManagerOverviewController::class, 'index']);
    Route::get('/admin/roles', [AdminUserController::class, 'roles']);
    Route::get('/admin/users', [AdminUserController::class, 'index']);
    Route::post('/admin/users', [AdminUserController::class, 'store']);
    Route::put('/admin/users/{id}', [AdminUserController::class, 'update'])->whereNumber('id');
    Route::delete('/admin/users/{id}', [AdminUserController::class, 'destroy'])->whereNumber('id');
    Route::get('/admin/permissions', [AdminPermissionsController::class, 'index']);
    Route::put('/admin/roles/{id}/permissions', [AdminPermissionsController::class, 'update'])->whereNumber('id');
    Route::get('/admin/audit-logs', [AdminAuditController::class, 'index']);
    // System Administrator - System Settings CRUD
    Route::get('/admin/settings', [SystemSettingsController::class, 'index']);

    Route::post('/admin/settings', [SystemSettingsController::class, 'store']);

    Route::put('/admin/settings/{id}', [SystemSettingsController::class, 'update'])
        ->whereNumber('id');

    Route::delete('/admin/settings/{id}', [SystemSettingsController::class, 'destroy'])
        ->whereNumber('id');
});
