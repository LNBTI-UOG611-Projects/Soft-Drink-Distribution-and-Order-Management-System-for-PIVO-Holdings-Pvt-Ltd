<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductStatusRequest extends FormRequest
{
    /**
     * Determine whether the user is authorized
     * to update the product status.
     */
    public function authorize(): bool
    {
        return $this->user()?->can('manage_products') ?? false;
    }

    /**
     * Get the validation rules for updating
     * the product status.
     */
    public function rules(): array
    {
        return [
            'status' => [
                'required',
                'string',
                Rule::in(['active', 'inactive']),
            ],

            'product_name' => ['missing'],
            'description' => ['missing'],
            'unit_price' => ['missing'],
            'id' => ['missing'],
            'created_at' => ['missing'],
            'updated_at' => ['missing'],
        ];
    }

    /**
     * Get custom validation error messages.
     */
    public function messages(): array
    {
        return [
            'status.required' => 'The product status is required.',

            'status.string' => 'The product status must be text.',

            'status.in' => 'The product status must be active or inactive.',

            'product_name.missing' => 'The product name cannot be modified through this endpoint.',

            'description.missing' => 'The description cannot be modified through this endpoint.',

            'unit_price.missing' => 'The unit price cannot be modified through this endpoint.',

            'id.missing' => 'The product ID cannot be modified.',

            'created_at.missing' => 'The creation timestamp is managed by the system.',

            'updated_at.missing' => 'The update timestamp is managed by the system.',
        ];
    }
}
