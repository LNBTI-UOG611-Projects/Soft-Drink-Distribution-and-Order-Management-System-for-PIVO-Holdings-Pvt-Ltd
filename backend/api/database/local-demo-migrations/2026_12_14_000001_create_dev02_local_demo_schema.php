<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function ensureLocalDatabase(): void
    {
        $connection = DB::connection();

        if (
            $connection->getDriverName() !== 'sqlite' ||
            realpath($connection->getDatabaseName()) !==
                realpath(database_path('database.sqlite'))
        ) {
            throw new RuntimeException(
                'This migration is only for the local PIVO demo SQLite database.'
            );
        }
    }

    public function up(): void
    {
        $this->ensureLocalDatabase();

        $tables = [
            'users', 'roles', 'user_roles',
            'shops', 'products', 'orders', 'order_items',
        ];

        foreach ($tables as $table) {
            if (Schema::hasTable($table)) {
                throw new RuntimeException(
                    "Table {$table} already exists. Local demo setup stopped."
                );
            }
        }

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('slug', 100)->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('user_roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')->cascadeOnDelete();
            $table->foreignId('role_id')
                ->constrained('roles')->cascadeOnDelete();
            $table->unique(['user_id', 'role_id']);
            $table->timestamps();
        });

        Schema::create('shops', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name', 150);
            $table->text('address');
            $table->string('contact_number', 20);
            $table->string('registration_status', 30)
                ->default('pending');
            $table->decimal('credit_limit', 12, 2)->default(0);
            $table->decimal('outstanding_balance', 12, 2)
                ->default(0);
            $table->foreignId('owner_user_id')
                ->constrained('users')->restrictOnDelete();
            $table->foreignId('managed_by_user_id')
                ->nullable()
                ->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('product_name', 150);
            $table->text('description')->nullable();
            $table->decimal('unit_price', 12, 2);
            $table->string('status', 20)->default('active');
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')
                ->constrained('shops')->restrictOnDelete();
            $table->foreignId('placed_by_user_id')
                ->constrained('users')->restrictOnDelete();
            $table->foreignId('approved_by_user_id')
                ->nullable()
                ->constrained('users')->nullOnDelete();
            $table->dateTime('order_date');
            $table->string('status', 30)->default('pending');
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->text('remarks')->nullable();
            $table->string('order_type', 20)->default('online');
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')
                ->constrained('orders')->restrictOnDelete();
            $table->foreignId('product_id')
                ->constrained('products')->restrictOnDelete();
            $table->unsignedInteger('quantity_ordered');
            $table->unsignedInteger('quantity_approved')->nullable();
            $table->decimal('unit_price', 12, 2);
            $table->decimal('subtotal', 12, 2);
            $table->unique(['order_id', 'product_id']);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        $this->ensureLocalDatabase();

        foreach ([
            'order_items', 'orders', 'products',
            'shops', 'user_roles', 'roles', 'users',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
