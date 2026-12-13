<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Product extends Model
{
    protected $fillable = [
        'product_name',
        'description',
        'unit_price',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
        ];
    }

    /**
     * Get the inventory associated with this product.
     */
    public function inventory(): HasOne
    {
        return $this->hasOne(Inventory::class);
    }
}
