<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ShopOrderApiTest extends TestCase
{
    private User $owner;
    private int $shopId;
    private int $productId;

    protected function setUp(): void
    {
        parent::setUp();

        // Never allow these tests to write to Supabase.
        if (
            config('database.default') !== 'sqlite' ||
            DB::connection()->getDatabaseName() !== ':memory:'
        ) {
            throw new \RuntimeException(
                'Tests require an isolated SQLite in-memory database.'
            );
        }

        // Create only the test tables needed by this module.
        // The project's PostgreSQL migrations are not executed.
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->timestamps();
        });

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
        });

        Schema::create('user_roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id');
            $table->foreignId('role_id');
        });

        Schema::create('shops', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name');
            $table->text('address');
            $table->string('contact_number');
            $table->string('registration_status');
            $table->decimal('credit_limit', 12, 2)->default(0);
            $table->decimal('outstanding_balance', 12, 2)
                ->default(0);
            $table->foreignId('owner_user_id');
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('product_name');
            $table->text('description')->nullable();
            $table->decimal('unit_price', 12, 2);
            $table->string('status');
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id');
            $table->foreignId('placed_by_user_id');
            $table->foreignId('approved_by_user_id')->nullable();
            $table->dateTime('order_date');
            $table->string('status')->default('pending');
            $table->string('order_type')->default('online');
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->text('remarks')->nullable();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id');
            $table->foreignId('product_id');
            $table->unsignedInteger('quantity_ordered');
            $table->unsignedInteger('quantity_approved')->nullable();
            $table->decimal('unit_price', 12, 2);
            $table->decimal('subtotal', 12, 2);
            $table->unique(['order_id', 'product_id']);
            $table->timestamps();
        });

        $this->owner = User::create([
            'name' => 'Test Shop Owner',
            'email' => 'owner@example.test',
            'password' => 'test-password',
        ]);

        $roleId = DB::table('roles')->insertGetId([
            'name' => 'Shop Owner',
            'slug' => 'shop-owner',
        ]);

        DB::table('user_roles')->insert([
            'user_id' => $this->owner->id,
            'role_id' => $roleId,
        ]);

        $this->shopId = DB::table('shops')->insertGetId([
            'shop_name' => 'Test PIVO Shop',
            'address' => 'Test Address',
            'contact_number' => '0771234567',
            'registration_status' => 'approved',
            'owner_user_id' => $this->owner->id,
            'credit_limit' => 50000,
            'outstanding_balance' => 0,
        ]);

        $this->productId = DB::table('products')->insertGetId([
            'product_name' => 'Mango Nectar',
            'description' => 'Test product',
            'unit_price' => '125.50',
            'status' => 'active',
        ]);
    }

    public function test_guest_and_non_owner_cannot_access_orders(): void
    {
        $this->getJson('/api/shop-owner/orders')
            ->assertUnauthorized();

        $nonOwner = User::create([
            'name' => 'Other User',
            'email' => 'other@example.test',
            'password' => 'test-password',
        ]);

        $this->actingAs($nonOwner)
            ->getJson('/api/shop-owner/orders')
            ->assertForbidden();
    }

    public function test_owner_can_create_view_update_and_cancel_order(): void
    {
        $this->actingAs($this->owner);

        // CREATE
        $response = $this->postJson('/api/shop-owner/orders', [
            'shop_id' => $this->shopId,
            'remarks' => 'Deliver in the morning',
            'items' => [
                [
                    'product_id' => $this->productId,
                    'quantity_ordered' => 2,
                ],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.order_type', 'online')
            ->assertJsonPath('data.total_amount', '251.00');

        $orderId = $response->json('data.id');
        $itemId = $response->json('data.items.0.id');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'shop_id' => $this->shopId,
            'status' => 'pending',
        ]);

        $this->assertDatabaseHas('order_items', [
            'order_id' => $orderId,
            'product_id' => $this->productId,
            'quantity_ordered' => 2,
        ]);

        // READ: Order history
        $this->getJson('/api/shop-owner/orders')
            ->assertOk()
            ->assertJsonPath('data.0.id', $orderId);

        // READ: Order details
        $this->getJson("/api/shop-owner/orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath(
                'data.items.0.quantity_ordered',
                2
            );

        // UPDATE: Quantity 2 -> 3
        $this->patchJson("/api/shop-owner/orders/{$orderId}", [
            'remarks' => 'Updated order',
            'items' => [
                [
                    'id' => $itemId,
                    'quantity_ordered' => 3,
                ],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('data.total_amount', '376.50');

        $this->assertDatabaseHas('order_items', [
            'id' => $itemId,
            'quantity_ordered' => 3,
        ]);

        // CANCEL: Preserve the record
        $this->patchJson(
            "/api/shop-owner/orders/{$orderId}/cancel"
        )
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        // A cancelled order must not be editable.
        $this->patchJson("/api/shop-owner/orders/{$orderId}", [
            'remarks' => 'Should not be allowed',
        ])->assertStatus(409);
    }

    public function test_invalid_product_and_other_shop_are_rejected(): void
    {
        $this->actingAs($this->owner);

        $otherOwner = User::create([
            'name' => 'Another Owner',
            'email' => 'another@example.test',
            'password' => 'test-password',
        ]);

        $otherShopId = DB::table('shops')->insertGetId([
            'shop_name' => 'Another Shop',
            'address' => 'Another Address',
            'contact_number' => '0777654321',
            'registration_status' => 'approved',
            'owner_user_id' => $otherOwner->id,
        ]);

        // Cannot create an order for another owner's shop.
        $this->postJson('/api/shop-owner/orders', [
            'shop_id' => $otherShopId,
            'items' => [
                [
                    'product_id' => $this->productId,
                    'quantity_ordered' => 1,
                ],
            ],
        ])->assertNotFound();

        $inactiveId = DB::table('products')->insertGetId([
            'product_name' => 'Inactive Product',
            'unit_price' => '100.00',
            'status' => 'inactive',
        ]);

        // Cannot order inactive products.
        $this->postJson('/api/shop-owner/orders', [
            'shop_id' => $this->shopId,
            'items' => [
                [
                    'product_id' => $inactiveId,
                    'quantity_ordered' => 1,
                ],
            ],
        ])->assertUnprocessable();

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_owner_cannot_read_another_shops_orders(): void
    {
        $otherOwner = User::create([
            'name' => 'Another Owner',
            'email' => 'another@example.test',
            'password' => 'test-password',
        ]);

        $otherShopId = DB::table('shops')->insertGetId([
            'shop_name' => 'Another Shop',
            'address' => 'Another Address',
            'contact_number' => '0777654321',
            'registration_status' => 'approved',
            'owner_user_id' => $otherOwner->id,
        ]);

        $otherOrderId = DB::table('orders')->insertGetId([
            'shop_id' => $otherShopId,
            'placed_by_user_id' => $otherOwner->id,
            'order_date' => now(),
            'status' => 'pending',
            'order_type' => 'online',
            'total_amount' => '100.00',
        ]);

        $this->actingAs($this->owner);

        // Other shop's orders must not appear in history.
        $this->getJson('/api/shop-owner/orders')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        // Direct access to another shop's order is blocked.
        $this->getJson(
            "/api/shop-owner/orders/{$otherOrderId}"
        )->assertNotFound();
    }

    public function test_shop_owner_can_view_own_shop_and_product_prices(): void
    {
        $this->actingAs($this->owner);

        $this->getJson('/api/shop-owner/bootstrap')
            ->assertOk()
            ->assertJsonPath('data.shops.0.id', $this->shopId)
            ->assertJsonPath(
                'data.shops.0.shop_name',
                'Test PIVO Shop'
            )
            ->assertJsonPath(
                'data.products.0.product_name',
                'Mango Nectar'
            )
            ->assertJsonPath(
                'data.products.0.unit_price',
                '125.50'
            );
    }

    public function test_guest_cannot_view_shop_owner_data(): void
    {
        $this->getJson('/api/shop-owner/bootstrap')
            ->assertUnauthorized();
    }
}
