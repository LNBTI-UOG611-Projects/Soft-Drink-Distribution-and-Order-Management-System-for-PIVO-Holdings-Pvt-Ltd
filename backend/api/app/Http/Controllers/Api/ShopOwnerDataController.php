<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ShopOwnerDataController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        abort_unless($user, 401, 'Authentication required.');

        // Verify Shop Owner role.
        $roles = DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $user->id)
            ->pluck('roles.slug');

        $isShopOwner = $roles->contains(function ($slug) {
            return strtolower(
                preg_replace('/[^a-z0-9]/i', '', (string) $slug)
            ) === 'shopowner';
        });

        abort_unless(
            $isShopOwner,
            403,
            'Shop Owner access required.'
        );

        // Only shops belonging to the authenticated owner.
        $shops = Shop::query()
            ->where('owner_user_id', $user->id)
            ->orderBy('shop_name')
            ->get([
                'id',
                'shop_name',
                'registration_status',
                'credit_limit',
                'outstanding_balance',
            ]);

        // Active products with actual database prices.
        $products = Product::query()
            ->where('status', 'active')
            ->orderBy('product_name')
            ->get([
                'id',
                'product_name',
                'description',
                'unit_price',
            ]);

        return response()->json([
            'data' => [
                'shops' => $shops,
                'products' => $products,
            ],
        ]);
    }
}
