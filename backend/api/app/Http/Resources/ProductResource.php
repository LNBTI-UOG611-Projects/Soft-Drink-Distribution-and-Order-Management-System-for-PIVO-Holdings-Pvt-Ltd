<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    /**
     * Transform the product into an API response array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'product_name' => $this->product_name,

            'description' => $this->description,

            'unit_price' => $this->unit_price,

            'status' => $this->status,

            'created_at' => $this->created_at?->toISOString(),

            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
