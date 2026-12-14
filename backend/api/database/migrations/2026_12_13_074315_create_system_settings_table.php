
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();

            // Unique identifier for each setting
            $table->string('key', 100)->unique();

            // Setting value
            $table->text('value')->nullable();

            // Data type: string, integer or boolean
            $table->string('type', 20)->default('string');

            // Description of the setting
            $table->string('description')->nullable();

            // Administrator who last updated the setting
            $table->foreignId('updated_by_user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
    }
};
