<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Requests\UpdateProductStatusRequest;
use App\Http\Resources\ProductResource;
use App\Services\ProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    public function __construct(
        private readonly ProductService $productService
    ) {}

    /**
     * Retrieve products according to the user's permissions.
     */
    public function index(
        Request $request
    ): AnonymousResourceCollection {
        $includeInactive = $this->canViewInactiveProducts($request);

        $products = $this->productService->getProducts(
            $includeInactive
        );

        return ProductResource::collection($products);
    }

    /**
     * Retrieve an individual product.
     */
    public function show(
        Request $request,
        int $id
    ): ProductResource {
        $includeInactive = $this->canViewInactiveProducts($request);

        $product = $this->productService->getProduct(
            $id,
            $includeInactive
        );

        return new ProductResource($product);
    }

    /**
     * Register a product and initialize its inventory.
     */
    public function store(
        StoreProductRequest $request
    ): JsonResponse {
        $product = $this->productService->createProduct(
            $request->validated()
        );

        return (new ProductResource($product))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Update an existing product.
     */
    public function update(
        UpdateProductRequest $request,
        int $id
    ): ProductResource {
        $product = $this->productService->updateProduct(
            $id,
            $request->validated()
        );

        return new ProductResource($product);
    }

    /**
     * Activate or deactivate an existing product.
     */
    public function updateStatus(
        UpdateProductStatusRequest $request,
        int $id
    ): ProductResource {
        $product = $this->productService->updateProductStatus(
            $id,
            $request->validated('status')
        );

        return new ProductResource($product);
    }

    /**
     * Authorize product retrieval and determine whether
     * inactive products can be included.
     */
    private function canViewInactiveProducts(
        Request $request
    ): bool {
        $user = $request->user();

        abort_if($user === null, 401, 'Unauthenticated.');

        abort_unless(
            $user->can('view_products'),
            403,
            'You are not authorized to view products.'
        );

        return $user->can('manage_products')
            || $user->can('view_business_reports');
    }
}
