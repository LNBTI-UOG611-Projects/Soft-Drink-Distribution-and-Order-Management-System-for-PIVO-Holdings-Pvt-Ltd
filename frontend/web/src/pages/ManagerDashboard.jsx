
import { useEffect, useState } from 'react';
import {
  DEMO_MODE,
  explainApiError,
  managementApi,
} from '../lib/managementApi.js';

// Sample data is used only while Demo Mode is enabled.
const sample = {
  users: 21,
  shops: 32,
  products: 4,
  orders: 57,
  deliveries: 25,
  invoices: 44,

  gross_order_amount: 395000,
  invoice_amount: 359000,
  recorded_payment_amount: 275000,
  verified_payment_amount: 250000,

  completed_deliveries: 15,
  failed_deliveries: 2,
  delivery_success_rate: 60,
  low_stock_count: 1,

  daily_order_trend: [
    {
      date: '2026-12-10',
      order_count: 18,
      total_amount: 112000,
    },
    {
      date: '2026-12-11',
      order_count: 22,
      total_amount: 153000,
    },
    {
      date: '2026-12-12',
      order_count: 17,
      total_amount: 130000,
    },
  ],

  orders_by_status: [
    { status: 'pending', count: 12, amount: 66000 },
    { status: 'approved', count: 30, amount: 209000 },
    { status: 'delivered', count: 15, amount: 120000 },
  ],

  payments_by_status: [
    { status: 'verified', count: 18, amount: 250000 },
    { status: 'pending', count: 2, amount: 25000 },
  ],

  deliveries_by_status: [
    { status: 'delivered', count: 15 },
    { status: 'in_transit', count: 8 },
    { status: 'failed', count: 2 },
  ],

  inventory: [
    {
      id: 1,
      product_name: 'PIVO Mango',
      quantity_on_hand: 100,
      quantity_reserved: 25,
      quantity_available: 75,
      reorder_level: 20,
      low_stock: false,
    },
    {
      id: 2,
      product_name: 'PIVO Mixed Fruit',
      quantity_on_hand: 20,
      quantity_reserved: 10,
      quantity_available: 10,
      reorder_level: 25,
      low_stock: true,
    },
  ],
};

// Format numerical values.
const fmt = (value) =>
  new Intl.NumberFormat('en-LK', {
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

// Format status labels.
const formatTitle = (value) =>
  String(value || 'Unknown').replaceAll('_', ' ');

// Reusable bar chart.
function Bars({ rows, field = 'count', money = false }) {
  if (!rows?.length) {
    return (
      <p className="text-sm text-gray-500">
        No records found for this period.
      </p>
    );
  }

  const max = Math.max(
    1,
    ...rows.map((row) => Number(row[field] ?? 0))
  );

  return (
    <div className="space-y-3">
      {rows.map((row, index) => {
        const value = Number(row[field] ?? 0);
        const percentage = Math.min(
          100,
          Math.max(0, (value / max) * 100)
        );

        return (
          <div key={`${row.status}-${index}`}>
            <div className="mb-1 flex justify-between gap-3 text-sm">
              <span className="capitalize">
                {formatTitle(row.status)}
              </span>

              <strong>
                {money ? 'LKR ' : ''}
                {fmt(value)}
              </strong>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-pivo-red"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Reusable KPI card.
function StatCard({ label, value }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">{label}</p>

      <p className="mt-2 text-2xl font-extrabold text-pivo-red">
        {fmt(value)}
      </p>
    </div>
  );
}

export default function ManagerDashboard() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [metrics, setMetrics] = useState(
    DEMO_MODE ? sample : null
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Retrieve reports from Laravel API.
  async function reload() {
    setError('');

    if (from && to && to < from) {
      setError('End date must be on or after start date.');
      return;
    }

    setLoading(true);

    try {
      if (DEMO_MODE) {
        setMetrics(sample);
      } else {
        const response = await managementApi.overview({
          from: from || undefined,
          to: to || undefined,
        });

        setMetrics(response);
      }
    } catch (err) {
      setMetrics(null);
      setError(explainApiError(err));
    } finally {
      setLoading(false);
    }
  }

  // Load initial dashboard data.
  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      if (DEMO_MODE) {
        setMetrics(sample);
        return;
      }

      setLoading(true);

      try {
        const response = await managementApi.overview();

        if (active) {
          setMetrics(response);
        }
      } catch (err) {
        if (active) {
          setError(explainApiError(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  // Dashboard KPI cards.
  const cards = [
    ['Total Orders', 'orders'],
    ['Total Order Value (LKR)', 'gross_order_amount'],
    ['Total Invoice Value (LKR)', 'invoice_amount'],
    ['Recorded Payments (LKR)', 'recorded_payment_amount'],
    ['Verified Payments (LKR)', 'verified_payment_amount'],
    ['Total Deliveries', 'deliveries'],
    ['Completed Deliveries', 'completed_deliveries'],
    ['Delivery Success Rate (%)', 'delivery_success_rate'],
    ['Low-stock Products', 'low_stock_count'],
    ['Total Shops', 'shops'],
    ['Total Products', 'products'],
    ['Total Invoices', 'invoices'],
  ];

  return (
    <main className="min-h-screen bg-pivo-background p-5 text-pivo-text sm:p-10">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Page Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-pivo-red">
              PIVO Holdings
            </p>

            <h1 className="text-3xl font-extrabold">
              Factory Manager Reports
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Monitor sales, revenue, inventory and delivery performance.
            </p>
          </div>

          <nav className="flex flex-wrap gap-3 text-sm">
            <a
              href="/"
              className="rounded-lg border bg-white p-3"
            >
              Homepage
            </a>

            <a
              href="/admin/users"
              className="rounded-lg border bg-white p-3"
            >
              Users
            </a>

            <a
              href="/admin/permissions"
              className="rounded-lg border bg-white p-3"
            >
              Permissions
            </a>
          </nav>
        </header>

        {/* Demo Mode Notification */}
        {DEMO_MODE && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
            DEMO MODE — Figures below are examples, not live
            Supabase data. Date filters will not change demo figures.
          </p>
        )}

        {/* Error Message */}
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-red-800"
          >
            {error}
          </p>
        )}

        {/* Report Date Filters */}
        <section className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
          <label className="text-sm">
            From date

            <input
              type="date"
              className="mt-1 block rounded-lg border p-2"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>

          <label className="text-sm">
            To date

            <input
              type="date"
              className="mt-1 block rounded-lg border p-2"
              min={from || undefined}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>

          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="rounded-lg bg-pivo-red px-5 py-2 font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Apply Filters'}
          </button>

          <button
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
              setError('');

              if (DEMO_MODE) {
                setMetrics(sample);
              }
            }}
            className="rounded-lg border bg-white px-5 py-2 font-semibold"
          >
            Clear Dates
          </button>
        </section>

        {loading && (
          <p className="text-sm text-gray-500">
            Loading dashboard reports...
          </p>
        )}

        {/* Main Dashboard */}
        {metrics && (
          <>
            {/* KPI Summary Cards */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map(([label, key]) => (
                <StatCard
                  key={key}
                  label={label}
                  value={metrics[key]}
                />
              ))}
            </section>

            <p className="text-sm text-gray-500">
              Order values can include cancelled or unpaid orders.
              Recorded payments include all verification statuses.
              Verified payments are reported separately. Inventory
              figures represent current stock and are not date-filtered.
            </p>

            {/* Performance Reports */}
            <section className="grid gap-4 lg:grid-cols-2">

              {/* Daily Order Value Trend */}
              <div className="rounded-xl border bg-white p-5">
                <h2 className="mb-5 text-lg font-bold">
                  Daily Order Value Trend (LKR)
                </h2>

                <Bars
                  rows={(metrics.daily_order_trend || []).map(
                    (row) => ({
                      status: row.date,
                      amount: row.total_amount,
                    })
                  )}
                  field="amount"
                  money
                />
              </div>

              {/* Daily Order Count */}
              <div className="rounded-xl border bg-white p-5">
                <h2 className="mb-5 text-lg font-bold">
                  Daily Order Count
                </h2>

                <Bars
                  rows={(metrics.daily_order_trend || []).map(
                    (row) => ({
                      status: row.date,
                      count: row.order_count,
                    })
                  )}
                />
              </div>

              {/* Sales by Status */}
              <div className="rounded-xl border bg-white p-5">
                <h2 className="mb-5 text-lg font-bold">
                  Sales / Orders by Status
                </h2>

                <Bars rows={metrics.orders_by_status} />
              </div>

              {/* Order Value by Status */}
              <div className="rounded-xl border bg-white p-5">
                <h2 className="mb-5 text-lg font-bold">
                  Order Value by Status (LKR)
                </h2>

                <Bars
                  rows={metrics.orders_by_status}
                  field="amount"
                  money
                />
              </div>

              {/* Payment Verification */}
              <div className="rounded-xl border bg-white p-5">
                <h2 className="mb-5 text-lg font-bold">
                  Payments by Verification Status
                </h2>

                <Bars
                  rows={metrics.payments_by_status}
                  field="amount"
                  money
                />
              </div>

              {/* Delivery Performance */}
              <div className="rounded-xl border bg-white p-5">
                <h2 className="mb-5 text-lg font-bold">
                  Delivery Performance
                </h2>

                <Bars rows={metrics.deliveries_by_status} />

                <div className="mt-5 border-t pt-4 text-sm">
                  <p>
                    Completed Deliveries:{' '}
                    <strong>
                      {fmt(metrics.completed_deliveries)}
                    </strong>
                  </p>

                  <p className="mt-2">
                    Failed Deliveries:{' '}
                    <strong>
                      {fmt(metrics.failed_deliveries)}
                    </strong>
                  </p>

                  <p className="mt-2">
                    Delivery Success Rate:{' '}
                    <strong>
                      {fmt(metrics.delivery_success_rate)}%
                    </strong>
                  </p>
                </div>
              </div>
            </section>

            {/* Inventory Performance */}
            <section className="rounded-xl border bg-white p-5">
              <h2 className="mb-4 text-lg font-bold">
                Inventory Performance
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="p-3">Product</th>
                      <th className="p-3">On Hand</th>
                      <th className="p-3">Reserved</th>
                      <th className="p-3">Available</th>
                      <th className="p-3">Reorder Level</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(metrics.inventory || []).map((row) => (
                      <tr key={row.id} className="border-b">
                        <td className="p-3">
                          {row.product_name}
                        </td>

                        <td className="p-3">
                          {fmt(row.quantity_on_hand)}
                        </td>

                        <td className="p-3">
                          {fmt(row.quantity_reserved)}
                        </td>

                        <td className="p-3">
                          {fmt(row.quantity_available)}
                        </td>

                        <td className="p-3">
                          {fmt(row.reorder_level)}
                        </td>

                        <td
                          className={`p-3 ${
                            row.low_stock
                              ? 'font-bold text-red-700'
                              : 'text-green-700'
                          }`}
                        >
                          {row.low_stock
                            ? 'Reorder needed'
                            : 'Sufficient'}
                        </td>
                      </tr>
                    ))}

                    {(!metrics.inventory ||
                      metrics.inventory.length === 0) && (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-5 text-center text-gray-500"
                        >
                          No inventory records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
