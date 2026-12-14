<?php

namespace Tests\Unit;

use App\Http\Controllers\Api\ProductController;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Requests\UpdateProductStatusRequest;
use App\Http\Resources\ProductResource;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Mockery;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class ProductControllerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->assertTrue(
            app()->environment('testing'),
            'The application must use the testing environment.'
        );

        $this->assertSame(
            'sqlite',
            config('database.default')
        );

        $this->assertSame(
            ':memory:',
            config('database.connections.sqlite.database')
        );

        $this->assertEmpty(
            config('database.connections.sqlite.url')
        );
    }

    /**
     * TC-CTRL-07:
     * Reject unauthenticated product retrieval.
     */
    public function test_unauthenticated_user_cannot_retrieve_products(): void
    {
        $service = Mockery::mock(ProductService::class);

        $service->shouldNotReceive('getProducts');

        $request = Request::create('/api/products', 'GET');

        $request->setUserResolver(fn () => null);

        $controller = new ProductController($service);

        try {
            $controller->index($request);

            $this->fail('Expected an HTTP 401 exception.');
        } catch (HttpException $exception) {
            $this->assertSame(401, $exception->getStatusCode());
        }
    }

    /**
     * TC-CTRL-08:
     * Reject users without product viewing permission.
     */
    public function test_user_without_view_permission_cannot_retrieve_products(): void
    {
        $service = Mockery::mock(ProductService::class);

        $service->shouldNotReceive('getProducts');

        $user = Mockery::mock(User::class);

        $user->shouldReceive('can')
            ->with('view_products')
            ->once()
            ->andReturn(false);

        $request = Request::create('/api/products', 'GET');

        $request->setUserResolver(fn () => $user);

        $controller = new ProductController($service);

        try {
            $controller->index($request);

            $this->fail('Expected an HTTP 403 exception.');
        } catch (HttpException $exception) {
            $this->assertSame(403, $exception->getStatusCode());
        }
    }

    /**
     * TC-CTRL-09 to TC-CTRL-12:
     * Determine product visibility from permissions.
     */
    #[DataProvider('productVisibilityProvider')]
    public function test_product_visibility_is_based_on_permissions(
        bool $canManageProducts,
        bool $canViewBusinessReports,
        bool $includeInactive
    ): void {
        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('getProducts')
            ->once()
            ->with($includeInactive)
            ->andReturn(new Collection);

        $user = Mockery::mock(User::class);

        $user->shouldReceive('can')
            ->with('view_products')
            ->once()
            ->andReturn(true);

        $user->shouldReceive('can')
            ->with('manage_products')
            ->once()
            ->andReturn($canManageProducts);

        if (! $canManageProducts) {
            $user->shouldReceive('can')
                ->with('view_business_reports')
                ->once()
                ->andReturn($canViewBusinessReports);
        }

        $request = Request::create('/api/products', 'GET');

        $request->setUserResolver(fn () => $user);

        $controller = new ProductController($service);

        $response = $controller->index($request);

        $this->assertInstanceOf(
            AnonymousResourceCollection::class,
            $response
        );
    }

    public static function productVisibilityProvider(): array
    {
        return [
            'store manager permissions' => [
                true,
                false,
                true,
            ],

            'factory manager permissions' => [
                false,
                true,
                true,
            ],

            'sales representative permissions' => [
                false,
                false,
                false,
            ],

            'shop owner permissions' => [
                false,
                false,
                false,
            ],
        ];
    }

    /**
     * TC-CTRL-13:
     * Prevent client parameters from overriding permissions.
     */
    public function test_request_parameter_cannot_override_product_visibility(): void
    {
        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('getProducts')
            ->once()
            ->with(false)
            ->andReturn(new Collection);

        $user = Mockery::mock(User::class);

        $user->shouldReceive('can')
            ->with('view_products')
            ->once()
            ->andReturn(true);

        $user->shouldReceive('can')
            ->with('manage_products')
            ->once()
            ->andReturn(false);

        $user->shouldReceive('can')
            ->with('view_business_reports')
            ->once()
            ->andReturn(false);

        $request = Request::create(
            '/api/products',
            'GET',
            ['includeInactive' => true]
        );

        $request->setUserResolver(fn () => $user);

        $controller = new ProductController($service);

        $response = $controller->index($request);

        $this->assertInstanceOf(
            AnonymousResourceCollection::class,
            $response
        );
    }

    /**
     * TC-CTRL-14:
     * Retrieve an individual product.
     */
    public function test_can_retrieve_an_individual_product(): void
    {
        $product = $this->makeProduct();

        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('getProduct')
            ->once()
            ->with(1, true)
            ->andReturn($product);

        $request = $this->makeAuthorizedRequest();

        $controller = new ProductController($service);

        $response = $controller->show($request, 1);

        $this->assertInstanceOf(
            ProductResource::class,
            $response
        );

        $data = $response->resolve($request);

        $this->assertSame(1, $data['id']);

        $this->assertSame(
            'Mango Nectar',
            $data['product_name']
        );

        $this->assertSame(
            '180.00',
            $data['unit_price']
        );
    }

    /**
     * TC-CTRL-15:
     * Register a valid product.
     */
    public function test_can_register_a_product(): void
    {
        $validatedData = [
            'product_name' => 'Mango Nectar',
            'description' => 'Mango flavoured beverage',
            'unit_price' => '180.00',
        ];

        $product = $this->makeProduct();

        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('createProduct')
            ->once()
            ->with($validatedData)
            ->andReturn($product);

        $request = Mockery::mock(StoreProductRequest::class);

        $request->shouldReceive('validated')
            ->once()
            ->andReturn($validatedData);

        $controller = new ProductController($service);

        $response = $controller->store($request);

        $this->assertSame(
            201,
            $response->getStatusCode()
        );

        $data = $response->getData(true);

        $this->assertSame(
            'Mango Nectar',
            $data['data']['product_name']
        );

        $this->assertSame(
            'active',
            $data['data']['status']
        );
    }

    /**
     * TC-CTRL-16:
     * Update existing product details.
     */
    public function test_can_update_product_details(): void
    {
        $validatedData = [
            'product_name' => 'Premium Mango Nectar',
            'unit_price' => '230.00',
        ];

        $product = $this->makeProduct($validatedData);

        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('updateProduct')
            ->once()
            ->with(1, $validatedData)
            ->andReturn($product);

        $request = Mockery::mock(UpdateProductRequest::class);

        $request->shouldReceive('validated')
            ->once()
            ->andReturn($validatedData);

        $controller = new ProductController($service);

        $response = $controller->update($request, 1);

        $this->assertInstanceOf(
            ProductResource::class,
            $response
        );

        $data = $response->resolve(Request::create('/'));

        $this->assertSame(
            'Premium Mango Nectar',
            $data['product_name']
        );

        $this->assertSame(
            '230.00',
            $data['unit_price']
        );
    }

    /**
     * TC-CTRL-17:
     * Deactivate an existing product.
     */
    public function test_can_deactivate_a_product(): void
    {
        $product = $this->makeProduct([
            'status' => 'inactive',
        ]);

        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('updateProductStatus')
            ->once()
            ->with(1, 'inactive')
            ->andReturn($product);

        $request = Mockery::mock(
            UpdateProductStatusRequest::class
        );

        $request->shouldReceive('validated')
            ->once()
            ->with('status')
            ->andReturn('inactive');

        $controller = new ProductController($service);

        $response = $controller->updateStatus($request, 1);

        $data = $response->resolve(Request::create('/'));

        $this->assertSame(1, $data['id']);

        $this->assertSame(
            'inactive',
            $data['status']
        );
    }

    /**
     * TC-CTRL-18:
     * Ensure restricted attributes are not exposed.
     */
    public function test_product_resource_exposes_only_permitted_attributes(): void
    {
        $product = $this->makeProduct([
            'internal_note' => 'Restricted information',
            'unit_cost' => '100.00',
        ]);

        $product->setRelation(
            'inventory',
            new Inventory([
                'quantity_on_hand' => 100,
                'quantity_reserved' => 20,
                'reorder_level' => 30,
            ])
        );

        $resource = new ProductResource($product);

        $data = $resource->resolve(Request::create('/'));

        $this->assertEqualsCanonicalizing([
            'id',
            'product_name',
            'description',
            'unit_price',
            'status',
            'created_at',
            'updated_at',
        ], array_keys($data));

        $this->assertArrayNotHasKey(
            'internal_note',
            $data
        );

        $this->assertArrayNotHasKey(
            'unit_cost',
            $data
        );

        $this->assertArrayNotHasKey(
            'inventory',
            $data
        );

        $this->assertArrayNotHasKey(
            'quantity_on_hand',
            $data
        );

        $this->assertArrayNotHasKey(
            'quantity_reserved',
            $data
        );
    }

    /**
     * TC-CTRL-19:
     * Handle nonexistent products.
     */
    public function test_nonexistent_product_raises_not_found_exception(): void
    {
        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('getProduct')
            ->once()
            ->with(99999, true)
            ->andThrow(
                (new ModelNotFoundException)
                    ->setModel(Product::class, [99999])
            );

        $request = $this->makeAuthorizedRequest();

        $controller = new ProductController($service);

        $this->expectException(
            ModelNotFoundException::class
        );

        $controller->show($request, 99999);
    }

    /**
     * TC-CTRL-20:
     * Reject unauthorized individual product retrieval.
     */
    public function test_user_without_permission_cannot_retrieve_individual_product(): void
    {
        $service = Mockery::mock(ProductService::class);

        $service->shouldNotReceive('getProduct');

        $user = Mockery::mock(User::class);

        $user->shouldReceive('can')
            ->with('view_products')
            ->once()
            ->andReturn(false);

        $request = Request::create(
            '/api/products/1',
            'GET'
        );

        $request->setUserResolver(fn () => $user);

        $controller = new ProductController($service);

        try {
            $controller->show($request, 1);

            $this->fail('Expected an HTTP 403 exception.');
        } catch (HttpException $exception) {
            $this->assertSame(
                403,
                $exception->getStatusCode()
            );
        }
    }

    /**
     * TC-CTRL-21:
     * Reactivate a previously deactivated product.
     */
    public function test_can_reactivate_a_product(): void
    {
        $product = $this->makeProduct([
            'status' => 'active',
        ]);

        $service = Mockery::mock(ProductService::class);

        $service->shouldReceive('updateProductStatus')
            ->once()
            ->with(1, 'active')
            ->andReturn($product);

        $request = Mockery::mock(
            UpdateProductStatusRequest::class
        );

        $request->shouldReceive('validated')
            ->once()
            ->with('status')
            ->andReturn('active');

        $controller = new ProductController($service);

        $response = $controller->updateStatus($request, 1);

        $data = $response->resolve(Request::create('/'));

        $this->assertSame(1, $data['id']);

        $this->assertSame(
            'active',
            $data['status']
        );
    }

    /**
     * Create a reusable in-memory product.
     */
    private function makeProduct(array $attributes = []): Product
    {
        $product = new Product;

        $product->forceFill(array_merge([
            'id' => 1,
            'product_name' => 'Mango Nectar',
            'description' => 'Mango flavoured beverage',
            'unit_price' => '180.00',
            'status' => 'active',
            'created_at' => '2026-12-14 08:00:00',
            'updated_at' => '2026-12-14 08:00:00',
        ], $attributes));

        return $product;
    }

    /**
     * Create a request with simulated product permissions.
     */
    private function makeAuthorizedRequest(
        bool $canManageProducts = true,
        bool $canViewBusinessReports = false
    ): Request {
        $user = Mockery::mock(User::class);

        $user->shouldReceive('can')
            ->with('view_products')
            ->andReturn(true);

        $user->shouldReceive('can')
            ->with('manage_products')
            ->andReturn($canManageProducts);

        $user->shouldReceive('can')
            ->with('view_business_reports')
            ->andReturn($canViewBusinessReports);

        $request = Request::create('/api/products', 'GET');

        $request->setUserResolver(fn () => $user);

        return $request;
    }
}
