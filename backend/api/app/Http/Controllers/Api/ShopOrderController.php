<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ShopOrderController extends Controller
{
    private const MAX_TOTAL_CENTS = 999999999999;

    private function requireShopOwner(Request $request): void
    {
        $slugs = DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $request->user()->id)
            ->pluck('roles.slug');

        $isOwner = $slugs->contains(function ($slug) {
            return strtolower(
                preg_replace('/[^a-z0-9]/i', '', (string) $slug)
            ) === 'shopowner';
        });

        abort_unless($isOwner, 403, 'Shop Owner access required.');
    }

    private function ownedOrder(
        Request $request,
        int $id,
        bool $lock = false
    ): Order {
        $query = Order::query()
            ->whereHas(
                'shop',
                fn ($query) => $query->where(
                    'owner_user_id',
                    $request->user()->id
                )
            )
            ->whereKey($id);

        return ($lock ? $query->lockForUpdate() : $query)
            ->firstOrFail();
    }

    private function cents(string $amount): int
    {
        $parts = explode('.', $amount, 2);

        return (int) $parts[0] * 100
            + (int) str_pad(
                substr($parts[1] ?? '', 0, 2),
                2,
                '0'
            );
    }

    private function amount(int $cents): string
    {
        return sprintf(
            '%d.%02d',
            intdiv($cents, 100),
            $cents % 100
        );
    }

    // READ: Order history
    public function index(Request $request): JsonResponse
    {
        $this->requireShopOwner($request);

        $orders = Order::query()
            ->whereHas(
                'shop',
                fn ($query) => $query->where(
                    'owner_user_id',
                    $request->user()->id
                )
            )
            ->with([
                'shop:id,shop_name',
                'items.product:id,product_name',
            ])
            ->latest('id')
            ->paginate(20);

        return response()->json($orders);
    }

    // READ: Single order
    public function show(
        Request $request,
        int $order
    ): JsonResponse {
        $this->requireShopOwner($request);

        $record = $this->ownedOrder($request, $order);

        return response()->json([
            'data' => $record->load([
                'shop:id,shop_name',
                'items.product:id,product_name',
            ]),
        ]);
    }

    // CREATE: Place an online order
    public function store(Request $request): JsonResponse
    {
        $this->requireShopOwner($request);

        $data = $request->validate([
            'shop_id' => ['required', 'integer'],
            'remarks' => [
                'nullable', 'string', 'max:1000',
            ],
            'items' => [
                'required', 'array', 'min:1', 'max:25',
            ],
            'items.*.product_id' => [
                'required', 'integer', 'distinct',
            ],
            'items.*.quantity_ordered' => [
                'required', 'integer', 'min:1', 'max:10000',
            ],
        ]);

        $order = DB::transaction(function () use ($request, $data) {
            $shop = Shop::query()
                ->whereKey($data['shop_id'])
                ->where('owner_user_id', $request->user()->id)
                ->firstOrFail();

            if (!in_array(
                strtolower((string) $shop->registration_status),
                ['approved', 'active'],
                true
            )) {
                throw ValidationException::withMessages([
                    'shop_id' => 'Shop is not approved for ordering.',
                ]);
            }

            $ids = array_column($data['items'], 'product_id');

            $products = Product::query()
                ->whereIn('id', $ids)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($products->count() !== count($ids)) {
                throw ValidationException::withMessages([
                    'items' => 'One or more products are unavailable.',
                ]);
            }

            $rows = [];
            $totalCents = 0;

            foreach ($data['items'] as $item) {
                $product = $products->get(
                    (int) $item['product_id']
                );

                $unitCents = $this->cents(
                    (string) $product->unit_price
                );

                if ($unitCents < 0) {
                    throw ValidationException::withMessages([
                        'items' => 'Invalid product price.',
                    ]);
                }

                $lineCents = $unitCents
                    * (int) $item['quantity_ordered'];

                $totalCents += $lineCents;

                if ($totalCents > self::MAX_TOTAL_CENTS) {
                    throw ValidationException::withMessages([
                        'items' => 'Order total exceeds the allowed limit.',
                    ]);
                }

                $rows[] = [
                    'product_id' => $product->id,
                    'quantity_ordered' =>
                        (int) $item['quantity_ordered'],
                    'unit_price' => $this->amount($unitCents),
                    'subtotal' => $this->amount($lineCents),
                ];
            }

            $order = new Order();
            $order->shop_id = $shop->id;
            $order->placed_by_user_id = $request->user()->id;
            $order->order_date = now();
            $order->order_type = 'online';
            $order->status = 'pending';
            $order->total_amount = $this->amount($totalCents);
            $order->remarks = $data['remarks'] ?? null;
            $order->save();

            $order->items()->createMany($rows);

            return $order;
        });

        return response()->json([
            'message' => 'Order placed successfully.',
            'data' => $order->load([
                'shop:id,shop_name',
                'items.product:id,product_name',
            ]),
        ], 201);
    }

    // UPDATE: Pending order quantities and remarks
    public function update(
        Request $request,
        int $order
    ): JsonResponse {
        $this->requireShopOwner($request);

        $data = $request->validate([
            'remarks' => [
                'sometimes', 'nullable', 'string', 'max:1000',
            ],
            'items' => [
                'sometimes', 'array', 'min:1',
            ],
            'items.*.id' => [
                'required', 'integer', 'distinct',
            ],
            'items.*.quantity_ordered' => [
                'required', 'integer', 'min:1', 'max:10000',
            ],
        ]);

        if (
            !array_key_exists('remarks', $data)
            && !array_key_exists('items', $data)
        ) {
            throw ValidationException::withMessages([
                'order' => 'No changes provided.',
            ]);
        }

        $record = DB::transaction(
            function () use ($request, $order, $data) {
                $record = $this->ownedOrder(
                    $request,
                    $order,
                    true
                );

                abort_unless(
                    $record->status === 'pending',
                    409,
                    'Only pending orders can be edited.'
                );

                foreach ($data['items'] ?? [] as $row) {
                    $item = $record->items()
                        ->whereKey($row['id'])
                        ->lockForUpdate()
                        ->first();

                    if (!$item) {
                        throw ValidationException::withMessages([
                            'items' =>
                                'Order item does not belong to this order.',
                        ]);
                    }

                    $lineCents = $this->cents(
                        (string) $item->unit_price
                    ) * (int) $row['quantity_ordered'];

                    if ($lineCents > self::MAX_TOTAL_CENTS) {
                        throw ValidationException::withMessages([
                            'items' => 'Item total exceeds the allowed limit.',
                        ]);
                    }

                    $item->quantity_ordered =
                        $row['quantity_ordered'];

                    $item->subtotal = $this->amount($lineCents);
                    $item->save();
                }

                $totalCents = 0;

                foreach ($record->items()->get() as $item) {
                    $totalCents += $this->cents(
                        (string) $item->subtotal
                    );
                }

                if ($totalCents > self::MAX_TOTAL_CENTS) {
                    throw ValidationException::withMessages([
                        'items' => 'Order total exceeds the allowed limit.',
                    ]);
                }

                if (array_key_exists('remarks', $data)) {
                    $record->remarks = $data['remarks'];
                }

                $record->total_amount =
                    $this->amount($totalCents);

                $record->save();

                return $record;
            }
        );

        return response()->json([
            'message' => 'Pending order updated.',
            'data' => $record->load([
                'items.product:id,product_name',
            ]),
        ]);
    }

    // CANCEL: Preserve order history
    public function cancel(
        Request $request,
        int $order
    ): JsonResponse {
        $this->requireShopOwner($request);

        $record = DB::transaction(
            function () use ($request, $order) {
                $record = $this->ownedOrder(
                    $request,
                    $order,
                    true
                );

                abort_unless(
                    $record->status === 'pending',
                    409,
                    'Only pending orders can be cancelled.'
                );

                $record->status = 'cancelled';
                $record->save();

                return $record;
            }
        );

        return response()->json([
            'message' => 'Order cancelled.',
            'data' => $record,
        ]);
    }
}
