<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ProductApiTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Force an isolated, in-memory SQLite database.
        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        config()->set('database.connections.sqlite.url', null);

        DB::purge('sqlite');

        // Create only the table needed by these tests.
        Schema::connection('sqlite')->create('products', function (Blueprint $table) {
            $table->id();
            $table->string('product_name', 150);
            $table->text('description')->nullable();
            $table->decimal('unit_price', 12, 2);
            $table->string('status', 20)->default('active');
            $table->timestamps();
        });
    }

    public function test_returns_only_active_products(): void
    {
        Product::create([
            'product_name' => 'Mango Nectar',
            'description' => 'Mango drink',
            'unit_price' => 250,
            'status' => 'active',
        ]);

        Product::create([
            'product_name' => 'Unavailable Drink',
            'description' => 'Inactive product',
            'unit_price' => 200,
            'status' => 'inactive',
        ]);

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Mango Nectar')
            ->assertJsonMissing(['name' => 'Unavailable Drink']);
    }

    public function test_returns_empty_list_when_no_products_exist(): void
    {
        $this->getJson('/api/products')
            ->assertOk()
            ->assertExactJson([
                'data' => [],
            ]);
    }

    public function test_public_catalogue_does_not_expose_prices(): void
    {
        Product::create([
            'product_name' => 'Woodapple Nectar',
            'description' => 'Woodapple drink',
            'unit_price' => 300,
            'status' => 'active',
        ]);

        $response = $this->getJson('/api/products');

        $response->assertOk()
            ->assertJsonPath('data.0.name', 'Woodapple Nectar');

        $this->assertArrayNotHasKey(
            'unit_price',
            $response->json('data.0')
        );
    }
}
