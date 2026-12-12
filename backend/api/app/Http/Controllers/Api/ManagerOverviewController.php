<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ManagerOverviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Verify these slugs with the actual roles seeder; no access granted by default if they differ.
        $allowedSlugs = ['factory_manager', 'factory_owner', 'system_admin', 'system_administrator'];
        $allowed = DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $request->user()->id)
            ->whereIn('roles.slug', $allowedSlugs)
            ->exists();
        abort_unless($allowed, 403, 'Manager permission required.');

        return response()->json([
            'users' => DB::table('users')->count(),
            'shops' => DB::table('shops')->count(),
            'products' => DB::table('products')->count(),
            'orders' => DB::table('orders')->count(),
            'deliveries' => DB::table('deliveries')->count(),
            'invoices' => DB::table('invoices')->count(),
            'gross_order_amount' => DB::table('orders')->sum('total_amount'),
        ]);
    }
}
