<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicProductResource extends JsonResource
{
    /**
     * Transform the product into a public catalogue
     * response containing only permitted attributes.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'product_name' => $this->product_name,

            'description' => $this->description,
        ];
    }
}
