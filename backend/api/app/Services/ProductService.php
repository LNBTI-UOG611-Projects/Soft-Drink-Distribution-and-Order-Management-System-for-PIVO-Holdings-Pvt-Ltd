<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProductService
{
    /**
     * Retrieve active products for the public catalogue.
     */
    public function getPublicProducts(): Collection
    {
        return $this->productQuery(false)
            ->orderBy('product_name')
            ->orderBy('id')
            ->get();
    }

    /**
     * Retrieve products according to the permitted visibility.
     */
    public function getProducts(bool $includeInactive = false): Collection
    {
        return $this->productQuery($includeInactive)
            ->orderBy('product_name')
            ->orderBy('id')
            ->get();
    }

    /**
     * Retrieve an individual product according to the
     * permitted visibility.
     */
    public function getProduct(
        int $productId,
        bool $includeInactive = false
    ): Product {
        return $this->productQuery($includeInactive)
            ->findOrFail($productId);
    }

    /**
     * Create a product and initialize its inventory
     * within a single database transaction.
     */
    public function createProduct(array $data): Product
    {
        try {
            return DB::transaction(function () use ($data) {
                $productName = trim($data['product_name']);

                $this->ensureUniqueProductName($productName);

                $product = Product::create([
                    'product_name' => $productName,
                    'description' => $data['description'] ?? null,
                    'unit_price' => $data['unit_price'],
                    'status' => 'active',
                ]);

                $product->inventory()->create([
                    'quantity_on_hand' => 0,
                    'quantity_reserved' => 0,
                    'reorder_level' => 0,
                ]);

                return $product->load('inventory');
            });
        } catch (QueryException $exception) {
            $this->handleProductQueryException($exception);
        }
    }

    /**
     * Update the permitted attributes of an existing product.
     */
    public function updateProduct(
        int $productId,
        array $data
    ): Product {
        try {
            return DB::transaction(function () use ($productId, $data) {
                $product = Product::query()
                    ->lockForUpdate()
                    ->findOrFail($productId);

                $attributes = [];

                if (array_key_exists('product_name', $data)) {
                    $productName = trim($data['product_name']);

                    $this->ensureUniqueProductName(
                        $productName,
                        $productId
                    );

                    $attributes['product_name'] = $productName;
                }

                if (array_key_exists('description', $data)) {
                    $attributes['description'] = $data['description'];
                }

                if (array_key_exists('unit_price', $data)) {
                    $attributes['unit_price'] = $data['unit_price'];
                }

                $product->update($attributes);

                return $product->load('inventory');
            });
        } catch (QueryException $exception) {
            $this->handleProductQueryException($exception);
        }
    }

    /**
     * Activate or deactivate a product without modifying
     * its inventory or historical records.
     */
    public function updateProductStatus(
        int $productId,
        string $status
    ): Product {
        if (! in_array($status, ['active', 'inactive'], true)) {
            throw ValidationException::withMessages([
                'status' => ['The selected product status is invalid.'],
            ]);
        }

        return DB::transaction(function () use ($productId, $status) {
            $product = Product::query()
                ->lockForUpdate()
                ->findOrFail($productId);

            $product->update([
                'status' => $status,
            ]);

            return $product->load('inventory');
        });
    }

    /**
     * Ensure the product name is unique regardless of
     * capitalization and surrounding spaces.
     */
    private function ensureUniqueProductName(
        string $productName,
        ?int $excludeProductId = null
    ): void {
        $query = Product::query()
            ->whereRaw(
                'LOWER(BTRIM(product_name)) = LOWER(BTRIM(?))',
                [$productName]
            );

        if ($excludeProductId !== null) {
            $query->where('id', '!=', $excludeProductId);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'product_name' => [
                    'A product with this name already exists.',
                ],
            ]);
        }
    }

    /**
     * Build a product query according to the permitted visibility.
     */
    private function productQuery(
        bool $includeInactive = false
    ): Builder {
        $query = Product::query();

        if (! $includeInactive) {
            $query->where('status', 'active');
        }

        return $query;
    }

    /**
     * Convert a product-name uniqueness violation into
     * a user-friendly validation error.
     */
    private function handleProductQueryException(
        QueryException $exception
    ): never {
        if (
            ($exception->errorInfo[0] ?? null) === '23505'
            && str_contains(
                $exception->errorInfo[2] ?? '',
                'products_normalized_name_unique'
            )
        ) {
            throw ValidationException::withMessages([
                'product_name' => [
                    'A product with this name already exists.',
                ],
            ]);
        }

        throw $exception;
    }
}
