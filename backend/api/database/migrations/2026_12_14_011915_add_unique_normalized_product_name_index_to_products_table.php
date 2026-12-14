<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('
            CREATE UNIQUE INDEX products_normalized_name_unique
            ON products (LOWER(BTRIM(product_name)))
        ');
    }

    public function down(): void
    {
        DB::statement('
            DROP INDEX IF EXISTS products_normalized_name_unique
        ');
    }
};
