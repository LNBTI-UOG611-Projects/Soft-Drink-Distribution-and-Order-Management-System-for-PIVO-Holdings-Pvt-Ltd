<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function index(): JsonResponse
    {
        $products = Product::query()
            ->where('status', 'active')
            ->orderBy('id')
            ->limit(50)
            ->get(['id', 'product_name', 'description'])
            ->map(function (Product $product) {
                return [
                    'id' => $product->id,
                    'name' => $product->product_name,
                    'description' => $product->description,
                ];
            });

        return response()->json([
            'data' => $products,
        ]);
    }
}
