<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateProductRequest extends FormRequest
{
    /**
     * Determine whether the user is authorized
     * to update a product.
     */
    public function authorize(): bool
    {
        return $this->user()?->can('manage_products') ?? false;
    }

    /**
     * Get the validation rules for updating a product.
     */
    public function rules(): array
    {
        return [
            'product_name' => [
                'sometimes',
                'required',
                'string',
                'max:150',
            ],

            'description' => [
                'sometimes',
                'nullable',
                'string',
            ],

            'unit_price' => [
                'sometimes',
                'required',
                'numeric',
                'decimal:0,2',
                'min:0.01',
                'max:9999999999.99',
            ],

            'status' => ['missing'],
            'id' => ['missing'],
            'created_at' => ['missing'],
            'updated_at' => ['missing'],
        ];
    }

    /**
     * Ensure that at least one editable field
     * is provided.
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (! $this->hasAny([
                    'product_name',
                    'description',
                    'unit_price',
                ])) {
                    $validator->errors()->add(
                        'product',
                        'At least one editable product field must be provided.'
                    );
                }
            },
        ];
    }

    /**
     * Get custom validation error messages.
     */
    public function messages(): array
    {
        return [
            'product_name.required' => 'The product name must not be empty.',

            'product_name.string' => 'The product name must be text.',

            'product_name.max' => 'The product name must not exceed 150 characters.',

            'description.string' => 'The description must be text.',

            'unit_price.required' => 'The unit price must not be empty.',

            'unit_price.numeric' => 'The unit price must be a valid number.',

            'unit_price.decimal' => 'The unit price must have at most two decimal places.',

            'unit_price.min' => 'The unit price must be at least 0.01.',

            'unit_price.max' => 'The unit price exceeds the maximum allowed value.',

            'status.missing' => 'Use the product status endpoint to change the status.',

            'id.missing' => 'The product ID cannot be modified.',

            'created_at.missing' => 'The creation timestamp is managed by the system.',

            'updated_at.missing' => 'The update timestamp is managed by the system.',
        ];
    }
}
