<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

/**
 * PIVO shared, clearly labelled, repeatable TEST records.
 *
 * Never runs accidentally: requires PIVO_ALLOW_SHARED_TEST_SEED=YES and
 * PIVO_TEST_PASSWORD (a strong secret chosen privately by the team).
 *
 * Inserts ONLY; never updates or deletes existing rows. Existing RBAC
 * role/permission definitions are preserved. All inserts are transactional.
 */
class PivoSharedTestDataSeeder extends Seeder
{
    private const PREFIX = 'TEST_PIVO_';

    public function run(): void
    {
        if (env('PIVO_ALLOW_SHARED_TEST_SEED') !== 'YES') {
            throw new RuntimeException('Seeding blocked. Team approval required; set PIVO_ALLOW_SHARED_TEST_SEED=YES explicitly.');
        }

        $password = (string) env('PIVO_TEST_PASSWORD', '');
        if (strlen($password) < 16) {
            throw new RuntimeException('Set a PRIVATE PIVO_TEST_PASSWORD of at least 16 characters before running.');
        }

        $required = [
            'users', 'roles', 'user_roles', 'shops', 'products', 'inventories',
            'orders', 'order_items', 'invoices', 'payments', 'payment_allocations',
            'deliveries', 'delivery_items', 'stock_receipts', 'stock_receipt_items',
            'stock_movements', 'return_requests', 'return_items',
            'notifications', 'audit_logs', 'permissions', 'role_permissions',
        ];
        foreach ($required as $table) {
            if (!Schema::hasTable($table)) {
                throw new RuntimeException("Table {$table} is missing. No test data was inserted.");
            }
        }

        // Verify the exact columns seen in the project's shared Supabase schema.
        // Fail early if a migration changes the contract.
        $columns = [
            'users' => ['name','email','password','status'],
            'roles' => ['slug'],
            'permissions' => ['name','slug','description'],
            'role_permissions' => ['role_id','permission_id'],
            'user_roles' => ['user_id','role_id'],
            'shops' => ['shop_name','address','contact_number','registration_status','credit_limit','outstanding_balance','owner_user_id','managed_by_user_id'],
            'products' => ['product_name','description','unit_price','status'],
            'inventories' => ['product_id','quantity_on_hand','quantity_reserved','reorder_level'],
            'orders' => ['shop_id','placed_by_user_id','approved_by_user_id','order_date','status','total_amount','remarks','order_type'],
            'order_items' => ['order_id','product_id','quantity_ordered','quantity_approved','unit_price','subtotal'],
            'invoices' => ['invoice_number','order_id','issue_date','due_date','total_amount','status'],
            'payments' => ['shop_id','recorded_by_user_id','verified_by_user_id','payment_date','amount','payment_method','reference_number','status','remarks'],
            'payment_allocations' => ['payment_id','invoice_id','allocated_amount'],
            'deliveries' => ['order_id','assigned_to_user_id','dispatched_by_user_id','status','scheduled_date','dispatched_at','delivered_at','proof_of_delivery','remarks','failure_reason'],
            'delivery_items' => ['delivery_id','order_item_id','quantity_dispatched','quantity_delivered'],
            'stock_receipts' => ['received_by_user_id','received_date','reference_number','remarks'],
            'stock_receipt_items' => ['stock_receipt_id','product_id','quantity_received','unit_cost','subtotal'],
            'stock_movements' => ['product_id','movement_type','quantity_change','reference_type','reference_id','performed_by_user_id','remarks'],
            'return_requests' => ['shop_id','order_id','requested_by_user_id','reviewed_by_user_id','request_date','reason','status','reviewed_at','remarks'],
            'return_items' => ['return_request_id','order_item_id','quantity_requested','quantity_approved','item_condition'],
            'notifications' => ['user_id','title','message','type','is_read'],
            'audit_logs' => ['user_id','action','entity_type','entity_id','old_values','new_values','ip_address'],
        ];
        foreach ($columns as $table => $names) {
            $missing = array_diff($names, Schema::getColumnListing($table));
            if ($missing) {
                throw new RuntimeException("{$table} is missing columns: " . implode(', ', $missing));
            }
        }

        $slugs = ['system_admin', 'factory_manager', 'sales_rep', 'store_manager',
            'delivery_person', 'shop_owner', 'finance_officer'];
        $roleIds = DB::table('roles')->whereIn('slug', $slugs)->pluck('id', 'slug')->all();
        foreach ($slugs as $slug) {
            if (!isset($roleIds[$slug])) {
                throw new RuntimeException("Missing role '{$slug}'. Ask Nethmini to run the existing RBAC seeder first.");
            }
        }

        // All inserts are rolled back together if ANY constraint fails.
        $counts = DB::transaction(function () use ($slugs, $roleIds, $password) {
            $counts = [];
            $today = now()->startOfDay();
            $now = now();
            $users = [];
            $displayNames = [
                'system_admin' => 'TEST PIVO System Admin',
                'factory_manager' => 'TEST PIVO Factory Manager',
                'sales_rep' => 'TEST PIVO Sales Representative',
                'store_manager' => 'TEST PIVO Store Manager',
                'delivery_person' => 'TEST PIVO Delivery Person',
                'shop_owner' => 'TEST PIVO Shop Owner',
                'finance_officer' => 'TEST PIVO Finance Officer',
            ];

            // Distinct .invalid addresses cannot accidentally receive real email.
            foreach ($slugs as $slug) {
                $email = "test-pivo-{$slug}@example.invalid";
                $users[$slug] = $this->insertOnce('users', ['email' => $email], [
                    'name' => $displayNames[$slug],
                    'password' => Hash::make($password),
                    'status' => 'active',
                ], $counts);
                $this->insertOnce('user_roles', [
                    'user_id' => $users[$slug], 'role_id' => $roleIds[$slug],
                ], [], $counts);
            }

            // Only TEST-prefixed sample permissions; existing real permissions are untouched.
            // These do not grant real app permissions unless someone explicitly codes for these slugs.
            foreach ([
                ['TEST_PIVO_view_reports', 'TEST PIVO View Reports', 'factory_manager'],
                ['TEST_PIVO_manage_test_users', 'TEST PIVO Manage Test Users', 'system_admin'],
                ['TEST_PIVO_confirm_test_delivery', 'TEST PIVO Confirm Test Delivery', 'delivery_person'],
            ] as [$slug, $name, $roleSlug]) {
                $permissionId = $this->insertOnce('permissions', ['slug' => $slug], [
                    'name' => $name,
                    'description' => 'Test-only permission for PIVO shared development data',
                ], $counts);
                $this->insertOnce('role_permissions', [
                    'role_id' => $roleIds[$roleSlug], 'permission_id' => $permissionId,
                ], [], $counts);
            }

            $shopSpecs = [
                ['TEST_PIVO_Galle_Shops', 'Galle, Sri Lanka', '0710000101', '450.00'],
                ['TEST_PIVO_Colombo_Shops', 'Colombo, Sri Lanka', '0710000102', '0.00'],
                ['TEST_PIVO_Kandy_Shops', 'Kandy, Sri Lanka', '0710000103', '400.00'],
            ];
            $shops = [];
            foreach ($shopSpecs as [$name, $address, $phone, $outstanding]) {
                $shops[] = $this->insertOnce('shops', ['shop_name' => $name], [
                    'address' => $address, 'contact_number' => $phone,
                    'registration_status' => 'approved',
                    'credit_limit' => '50000.00', 'outstanding_balance' => $outstanding,
                    'owner_user_id' => $users['shop_owner'],
                    'managed_by_user_id' => $users['sales_rep'],
                ], $counts);
            }

            $productSpecs = [
                ['TEST_PIVO_Cola_500ml', 'TEST product — cola soft drink', '150.00', 100, 2, 25, '95.00'],
                ['TEST_PIVO_Orange_500ml', 'TEST product — orange soft drink', '175.00', 80, 4, 20, '110.00'],
                ['TEST_PIVO_Lime_500ml', 'TEST product — lime soft drink', '160.00', 90, 1, 20, '100.00'],
            ];
            $products = [];
            foreach ($productSpecs as [$name, $desc, $price, $stock, $reserved, $reorder, $unitCost]) {
                $pid = $this->insertOnce('products', ['product_name' => $name], [
                    'description' => $desc, 'unit_price' => $price, 'status' => 'active',
                ], $counts);
                $products[] = ['id' => $pid, 'price' => $price, 'stock' => $stock, 'unitCost' => $unitCost];
                $this->insertOnce('inventories', ['product_id' => $pid], [
                    'quantity_on_hand' => $stock, 'quantity_reserved' => $reserved,
                    'reorder_level' => $reorder,
                ], $counts);
            }

            $receipts = [];
            foreach ($products as $i => $p) {
                $ref = 'TEST-PIVO-SR-0' . ($i + 1);
                $receiptId = $this->insertOnce('stock_receipts', ['reference_number' => $ref], [
                    'received_by_user_id' => $users['store_manager'],
                    'received_date' => $today->copy()->subDays(20 - $i)->toDateString(),
                    'remarks' => 'TEST_PIVO baseline stock receipt',
                ], $counts);
                $receipts[] = $receiptId;
                $this->insertOnce('stock_receipt_items', [
                    'stock_receipt_id' => $receiptId, 'product_id' => $p['id'],
                ], [
                    'quantity_received' => $p['stock'], 'unit_cost' => $p['unitCost'],
                    'subtotal' => number_format($p['stock'] * (float) $p['unitCost'], 2, '.', ''),
                ], $counts);
                $this->insertOnce('stock_movements', [
                    'product_id' => $p['id'], 'reference_type' => 'stock_receipt', 'reference_id' => $receiptId,
                ], [
                    'movement_type' => 'receipt', 'quantity_change' => $p['stock'],
                    'performed_by_user_id' => $users['store_manager'],
                    'remarks' => 'TEST_PIVO baseline stock movement',
                ], $counts);
            }

            $orderPlans = [
                ['TEST_PIVO_ORDER_A', $shops[0], 'approved', 'online', 0, 3, '450.00', 'unpaid'],
                ['TEST_PIVO_ORDER_B', $shops[1], 'delivered', 'assisted', 2, 5, '800.00', 'paid'],
                ['TEST_PIVO_ORDER_C', $shops[2], 'partially_delivered', 'online', 1, 4, '700.00', 'partially_paid'],
            ];
            $orders = [];
            $items = [];
            $invoices = [];
            foreach ($orderPlans as $i => [$marker, $shopId, $status, $type, $productIndex, $qty, $total, $invoiceStatus]) {
                $orderId = $this->insertOnce('orders', ['remarks' => $marker], [
                    'shop_id' => $shopId,
                    'placed_by_user_id' => $type === 'assisted' ? $users['sales_rep'] : $users['shop_owner'],
                    'approved_by_user_id' => $users['store_manager'],
                    'order_date' => $today->copy()->subDays(10 - $i)->toDateString(),
                    'status' => $status, 'total_amount' => $total, 'order_type' => $type,
                ], $counts);
                $orders[] = $orderId;
                $p = $products[$productIndex];
                $items[] = $this->insertOnce('order_items', [
                    'order_id' => $orderId, 'product_id' => $p['id'],
                ], [
                    'quantity_ordered' => $qty,
                    'quantity_approved' => $qty,
                    'unit_price' => $p['price'], 'subtotal' => $total,
                ], $counts);
                $invoiceNo = 'TEST-PIVO-INV-0' . ($i + 1);
                $invoices[] = $this->insertOnce('invoices', ['invoice_number' => $invoiceNo], [
                    'order_id' => $orderId,
                    'issue_date' => $today->copy()->subDays(10 - $i)->toDateString(),
                    'due_date' => $today->copy()->addDays(10 + $i)->toDateString(),
                    'total_amount' => $total, 'status' => $invoiceStatus,
                ], $counts);
            }

            $paymentPlans = [
                ['TEST-PIVO-PAY-A', $shops[0], '150.00', 'cheque', 'pending', null],
                ['TEST-PIVO-PAY-B', $shops[1], '800.00', 'cash', 'verified', $invoices[1]],
                ['TEST-PIVO-PAY-C', $shops[2], '300.00', 'bank_transfer', 'verified', $invoices[2]],
            ];
            foreach ($paymentPlans as $i => [$ref, $shopId, $amount, $method, $status, $invoiceId]) {
                $paymentId = $this->insertOnce('payments', ['reference_number' => $ref], [
                    'shop_id' => $shopId,
                    'recorded_by_user_id' => $users['finance_officer'],
                    'verified_by_user_id' => $status === 'verified' ? $users['finance_officer'] : null,
                    'payment_date' => $today->copy()->subDays(4 - $i)->toDateString(),
                    'amount' => $amount, 'payment_method' => $method,
                    'status' => $status, 'remarks' => 'TEST_PIVO baseline payment',
                ], $counts);
                if ($invoiceId !== null) {
                    $this->insertOnce('payment_allocations', [
                        'payment_id' => $paymentId, 'invoice_id' => $invoiceId,
                    ], ['allocated_amount' => $amount], $counts);
                }
            }

            $deliveryPlans = [
                ['TEST_PIVO_DELIVERY_A', $orders[0], $items[0], 'assigned', 3, null, null],
                ['TEST_PIVO_DELIVERY_B', $orders[1], $items[1], 'delivered', 5, 5, $today->copy()->subDays(2)->toDateTimeString()],
                ['TEST_PIVO_DELIVERY_C', $orders[2], $items[2], 'partially_delivered', 4, 2, $today->copy()->subDay()->toDateTimeString()],
                ['TEST_PIVO_DELIVERY_D', $orders[0], $items[0], 'failed', 3, 0, null],
            ];
            foreach ($deliveryPlans as $i => [$marker, $orderId, $itemId, $status, $dispatched, $delivered, $deliveredAt]) {
                $deliveryId = $this->insertOnce('deliveries', ['remarks' => $marker], [
                    'order_id' => $orderId,
                    'assigned_to_user_id' => $users['delivery_person'],
                    'dispatched_by_user_id' => $users['store_manager'],
                    'status' => $status,
                    'scheduled_date' => $today->copy()->subDays(3 - $i)->toDateString(),
                    'dispatched_at' => $i === 0 ? null : $today->copy()->subDays(3 - $i)->toDateTimeString(),
                    'delivered_at' => $deliveredAt,
                    'proof_of_delivery' => $status === 'delivered' ? 'TEST_PIVO proof only (not a real signature)' : null,
                    'failure_reason' => $status === 'failed' ? 'shop_closed' : null,
                ], $counts);
                $this->insertOnce('delivery_items', [
                    'delivery_id' => $deliveryId, 'order_item_id' => $itemId,
                ], [
                    'quantity_dispatched' => $dispatched,
                    'quantity_delivered' => $delivered,
                ], $counts);
            }

            foreach ([
                [1, 'approved', 'damaged', 1, 1],
                [2, 'pending', 'incorrect', 1, null],
            ] as [$index, $status, $condition, $requested, $approved]) {
                $marker = 'TEST_PIVO_RETURN_' . ($index + 1);
                $requestId = $this->insertOnce('return_requests', [
                    'remarks' => $marker,
                ], [
                    'shop_id' => $shops[$index], 'order_id' => $orders[$index],
                    'requested_by_user_id' => $users['shop_owner'],
                    'reviewed_by_user_id' => $status === 'approved' ? $users['store_manager'] : null,
                    'request_date' => $today->copy()->subDays(1)->toDateString(),
                    'reason' => 'TEST_PIVO return workflow scenario',
                    'status' => $status,
                    'reviewed_at' => $status === 'approved' ? $now : null,
                ], $counts);
                $this->insertOnce('return_items', [
                    'return_request_id' => $requestId, 'order_item_id' => $items[$index],
                ], [
                    'quantity_requested' => $requested,
                    'quantity_approved' => $approved,
                    'item_condition' => $condition,
                ], $counts);
            }

            foreach (['system_admin', 'shop_owner', 'delivery_person'] as $i => $slug) {
                $this->insertOnce('notifications', [
                    'user_id' => $users[$slug], 'title' => 'TEST_PIVO_ALERT_' . ($i + 1),
                ], [
                    'message' => 'TEST_PIVO sample notification for ' . $slug,
                    'type' => 'info', 'is_read' => $i === 0,
                ], $counts);
            }

            foreach (['users', 'orders', 'deliveries'] as $i => $entity) {
                $this->insertOnce('audit_logs', [
                    'action' => 'TEST_PIVO_SEEDED_' . strtoupper($entity),
                    'entity_type' => $entity,
                    'entity_id' => $i === 0 ? $users['system_admin'] : ($i === 1 ? $orders[0] : $orders[1]),
                ], [
                    'user_id' => $users['system_admin'],
                    'old_values' => null,
                    'new_values' => json_encode(['test_data' => true, 'source' => 'PivoSharedTestDataSeeder']),
                    'ip_address' => '127.0.0.1',
                ], $counts);
            }

            return $counts;
        });

        $this->command?->info('PIVO shared test-data seeding committed successfully.');
        foreach ($required as $table) {
            $added = $counts[$table] ?? 0;
            $this->command?->line("  {$table}: {$added} new records (existing TEST records preserved)");
        }
        $this->command?->warn('Existing user passwords were NOT changed on rerun. Never share passwords in public GitHub or chat.');
        $this->command?->warn('Existing RBAC rows were NOT changed; TEST-only permissions and their assignments may be added.');
    }

    /** Insert by stable TEST identifier, preserve existing rows on rerun. */
    private function insertOnce(string $table, array $unique, array $values, array &$counts): int
    {
        $existing = DB::table($table)->where($unique)->first(['id']);
        if ($existing !== null) {
            return (int) $existing->id;
        }
        $columns = Schema::getColumnListing($table);
        $values = array_merge($unique, $values);
        if (in_array('created_at', $columns, true)) {
            $values['created_at'] = now();
        }
        if (in_array('updated_at', $columns, true)) {
            $values['updated_at'] = now();
        }
        $id = DB::table($table)->insertGetId($values);
        $counts[$table] = ($counts[$table] ?? 0) + 1;
        return (int) $id;
    }
}
