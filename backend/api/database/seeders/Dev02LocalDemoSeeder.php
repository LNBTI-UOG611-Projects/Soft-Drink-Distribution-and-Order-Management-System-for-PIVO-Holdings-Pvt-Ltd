<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class Dev02LocalDemoSeeder extends Seeder
{
    public function run(): void
    {
        $connection = DB::connection();

        // Prevent writes to Supabase or another database.
        if (
            !app()->environment('local') ||
            config('database.default') !== 'sqlite' ||
            $connection->getDriverName() !== 'sqlite' ||
            realpath($connection->getDatabaseName()) !==
                realpath(database_path('database.sqlite'))
        ) {
            throw new \RuntimeException(
                'Demo seeder only supports the local SQLite database.'
            );
        }

        $password = env('DEV02_DEMO_PASSWORD');

        if (!is_string($password) || strlen($password) < 12) {
            throw new \RuntimeException(
                'Set DEV02_DEMO_PASSWORD in your local .env (12+ characters).'
            );
        }

        DB::transaction(function () use ($password) {
            $now = now();

            // 1. Local demo Shop Owner
            $owner = User::firstOrCreate(
                ['email' => 'dev02.owner@example.test'],
                [
                    'name' => 'PIVO Demo Shop Owner',
                    'password' => Hash::make($password),
                ]
            );

            // 2. Shop Owner role
            $roleId = DB::table('roles')
                ->where('slug', 'shop-owner')
                ->value('id');

            if (!$roleId) {
                $roleId = DB::table('roles')->insertGetId([
                    'name' => 'Shop Owner',
                    'slug' => 'shop-owner',
                    'description' => 'Local demonstration role',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            DB::table('user_roles')->insertOrIgnore([
                'user_id' => $owner->id,
                'role_id' => $roleId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            // 3. Demo shop
            $shopExists = DB::table('shops')
                ->where('owner_user_id', $owner->id)
                ->where('shop_name', 'PIVO Dev02 Demo Shop')
                ->exists();

            if (!$shopExists) {
                DB::table('shops')->insert([
                    'shop_name' => 'PIVO Dev02 Demo Shop',
                    'address' => 'Demo Address - Colombo',
                    'contact_number' => '0700000000',
                    'registration_status' => 'approved',
                    'credit_limit' => '50000.00',
                    'outstanding_balance' => '0.00',
                    'owner_user_id' => $owner->id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            // 4. Illustrative product prices
            $products = [
                ['Mango Nectar', '125.50'],
                ['Mixed Fruit Nectar', '140.00'],
                ['Woodapple Nectar', '115.00'],
                ['Aloe Vera Nectar', '135.00'],
            ];

            foreach ($products as [$name, $price]) {
                if (!DB::table('products')
                    ->where('product_name', $name)
                    ->exists()) {
                    DB::table('products')->insert([
                        'product_name' => $name,
                        'description' => 'Local demo product',
                        'unit_price' => $price,
                        'status' => 'active',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        });

        $this->command?->info(
            'Developer 02 local demo data created successfully.'
        );
    }
}
