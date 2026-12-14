<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ManagerOverviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user && DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $user->id)
            ->whereIn('roles.slug', ['factory_manager', 'system_admin'])->exists(), 403,
            'Factory manager permission required.');
        $dates = $request->validate([
            'from' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ]);
        if (!empty($dates['from']) && !empty($dates['to']) && $dates['to'] < $dates['from']) {
            return response()->json(['message' => 'End date must be on or after start date.'], 422);
        }
        $from = $dates['from'] ?? null;
        $to = $dates['to'] ?? null;
        $filter = function ($query, string $column) use ($from, $to) {
            if ($from) $query->whereDate($column, '>=', $from);
            if ($to) $query->whereDate($column, '<=', $to);
            return $query;
        };
        $orders = $filter(DB::table('orders'), 'order_date');
        $invoices = $filter(DB::table('invoices'), 'issue_date');
        $payments = $filter(DB::table('payments'), 'payment_date');
        $deliveries = $filter(DB::table('deliveries'), 'scheduled_date');
        $stock = DB::table('inventories as i')
            ->join('products as p', 'p.id', '=', 'i.product_id')
            ->select('p.id', 'p.product_name', 'i.quantity_on_hand', 'i.quantity_reserved', 'i.reorder_level')
            ->orderBy('p.product_name')->get()
            ->map(function ($row) {
                $row->quantity_available = (int) $row->quantity_on_hand - (int) $row->quantity_reserved;
                $row->low_stock = $row->quantity_available <= (int) $row->reorder_level;
                return $row;
            });

        return response()->json([
            'period' => ['from' => $from, 'to' => $to],
            'users' => DB::table('users')->count(),
            'shops' => DB::table('shops')->count(),
            'products' => DB::table('products')->count(),
            'orders' => (clone $orders)->count(),
            'deliveries' => (clone $deliveries)->count(),
            'invoices' => (clone $invoices)->count(),
            'gross_order_amount' => (float) (clone $orders)->sum('total_amount'),
            
            // Payments include every status: use breakdown before interpreting money as collected revenue.
            'recorded_payment_amount' => (float) (clone $payments)->sum('amount'),
            'verified_payment_amount' => (float) (clone $payments)
                ->where('status', 'verified')
                ->sum('amount'),
            
            'invoice_amount' => (float) (clone $invoices)->sum('total_amount'),
            
            'orders_by_status' => (clone $orders)->select('status')->selectRaw('COUNT(*) as count, SUM(total_amount) as amount')
                ->groupBy('status')->orderBy('status')->get(),
            'daily_order_trend' => (clone $orders)
                ->selectRaw('DATE(order_date) as date, COUNT(*) as order_count, SUM(total_amount) as total_amount')
                ->groupByRaw('DATE(order_date)')
                ->orderBy('date')
                ->get(),
                
            'payments_by_status' => (clone $payments)->select('status')->selectRaw('COUNT(*) as count, SUM(amount) as amount')
                ->groupBy('status')->orderBy('status')->get(),


            'deliveries_by_status' => (clone $deliveries)->select('status')->selectRaw('COUNT(*) as count')
                ->groupBy('status')->orderBy('status')->get(),
            'completed_deliveries' => (clone $deliveries)
                ->where('status', 'delivered')
                ->count(),

            'failed_deliveries' => (clone $deliveries)
                ->where('status', 'failed')
                ->count(),

            'delivery_success_rate' => (clone $deliveries)->count() > 0
                ? round(
                    (clone $deliveries)->where('status', 'delivered')->count()
                    / (clone $deliveries)->count() * 100,
                    2
                )
                : 0,

                
            'inventory' => $stock,
            'low_stock_count' => $stock->where('low_stock', true)->count(),
        ]);
    }
}
