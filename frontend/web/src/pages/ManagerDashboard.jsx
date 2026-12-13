import { useEffect, useState } from 'react';
import { DEMO_MODE, explainApiError, managementApi } from '../lib/managementApi.js';
const sample = {
  users: 21, shops: 32, products: 4, orders: 57, deliveries: 25, invoices: 44,
  gross_order_amount: 395000, invoice_amount: 359000, recorded_payment_amount: 275000,
  low_stock_count: 1,
  orders_by_status: [{ status: 'pending', count: 12, amount: 66000 }, { status: 'approved', count: 30, amount: 209000 }, { status: 'delivered', count: 15, amount: 120000 }],
  payments_by_status: [{ status: 'verified', count: 18, amount: 250000 }, { status: 'pending', count: 2, amount: 25000 }],
  deliveries_by_status: [{ status: 'delivered', count: 15 }, { status: 'in_transit', count: 8 }, { status: 'failed', count: 2 }],
  inventory: [{ id: 1, product_name: 'PIVO Mango', quantity_on_hand: 100, quantity_reserved: 25, quantity_available: 75, reorder_level: 20, low_stock: false },
    { id: 2, product_name: 'PIVO Mixed Fruit', quantity_on_hand: 20, quantity_reserved: 10, quantity_available: 10, reorder_level: 25, low_stock: true }],
};
const fmt = (n) => new Intl.NumberFormat('en-LK', { maximumFractionDigits: 2 }).format(Number(n ?? 0));
const title = (v) => String(v || 'Unknown').replaceAll('_', ' ');
function Bars({ rows, field = 'count', money = false }) {
  if (!rows?.length) return <p className="text-sm text-gray-500">No records found for this period.</p>;
  const max = Math.max(1, ...rows.map((row) => Number(row[field] ?? 0)));
  return <div className="space-y-3">{rows.map((r, index) => <div key={`${r.status}-${index}`}>
    <div className="mb-1 flex justify-between text-sm"><span className="capitalize">{title(r.status)}</span><strong>{money ? 'LKR ' : ''}{fmt(r[field])}</strong></div>
    <div className="h-3 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-pivo-red" style={{ width: `${Math.max(0, Number(r[field] || 0) / max * 100)}%` }}/></div>
  </div>)}</div>;
}
export default function ManagerDashboard() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [metrics, setMetrics] = useState(DEMO_MODE ? sample : null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function reload() {
    setLoading(true); setError('');
    try { setMetrics(DEMO_MODE ? sample : await managementApi.overview({ from: from || undefined, to: to || undefined })); }
    catch (e) { setError(explainApiError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { reload(); }, []);
  const cards = [
    ['Total Orders', 'orders'], ['Recorded Order Value (LKR)', 'gross_order_amount'],
    ['Invoice Value (LKR)', 'invoice_amount'], ['Recorded Payments (LKR)', 'recorded_payment_amount'],
    ['Deliveries', 'deliveries'], ['Low-stock Products', 'low_stock_count'],
    ['Shops', 'shops'], ['Products', 'products'], ['Invoices', 'invoices'],
  ];
  return <main className="min-h-screen bg-pivo-background p-5 text-pivo-text sm:p-10">
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3"><div>
        <p className="text-xs font-bold uppercase tracking-widest text-pivo-red">PIVO Holdings</p><h1 className="text-3xl font-extrabold">Factory Manager Reports</h1></div>
        <nav className="flex flex-wrap gap-3 text-sm"><a href="/" className="rounded-lg border bg-white p-3">Homepage</a><a href="/admin/users" className="rounded-lg border bg-white p-3">Users</a><a href="/admin/permissions" className="rounded-lg border bg-white p-3">Permissions</a></nav>
      </header>
      {DEMO_MODE && <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">DEMO MODE — figures below are examples, not live Supabase data.</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
      <section className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
        <label className="text-sm">From date<input type="date" className="mt-1 block rounded-lg border p-2" value={from} onChange={(e) => setFrom(e.target.value)}/></label>
        <label className="text-sm">To date<input type="date" className="mt-1 block rounded-lg border p-2" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)}/></label>
        <button onClick={reload} disabled={loading} className="rounded-lg bg-pivo-red px-5 py-2 font-semibold text-white disabled:opacity-50">{loading ? 'Loading…' : 'Apply Filters'}</button>
      </section>
      {metrics && <>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([label, key]) => <div key={key} className="rounded-xl border bg-white p-5 shadow-sm"><p className="text-sm text-gray-500">{label}</p><p className="mt-2 text-2xl font-extrabold text-pivo-red">{fmt(metrics[key])}</p></div>)}</section>
        <p className="text-sm text-gray-500">Order values may include canceled/unpaid orders. Payment totals include all payment statuses; use status breakdown below before interpreting them as collected revenue. Inventory is the current snapshot, not date-filtered.</p>
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-5"><h2 className="mb-5 text-lg font-bold">Sales / Orders by Status</h2><Bars rows={metrics.orders_by_status}/></div>
          <div className="rounded-xl border bg-white p-5"><h2 className="mb-5 text-lg font-bold">Order Value by Status (LKR)</h2><Bars rows={metrics.orders_by_status} field="amount" money/></div>
          <div className="rounded-xl border bg-white p-5"><h2 className="mb-5 text-lg font-bold">Payments by Verification Status</h2><Bars rows={metrics.payments_by_status} field="amount" money/></div>
          <div className="rounded-xl border bg-white p-5"><h2 className="mb-5 text-lg font-bold">Delivery Performance</h2><Bars rows={metrics.deliveries_by_status}/></div>
        </section>
        <section className="rounded-xl border bg-white p-5"><h2 className="mb-4 text-lg font-bold">Inventory Performance</h2><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b"><th className="p-3">Product</th><th className="p-3">On Hand</th><th className="p-3">Reserved</th><th className="p-3">Available</th><th className="p-3">Reorder Level</th><th className="p-3">Status</th></tr></thead><tbody>{(metrics.inventory || []).map((r) => <tr key={r.id} className="border-b"><td className="p-3">{r.product_name}</td><td className="p-3">{fmt(r.quantity_on_hand)}</td><td className="p-3">{fmt(r.quantity_reserved)}</td><td className="p-3">{fmt(r.quantity_available)}</td><td className="p-3">{fmt(r.reorder_level)}</td><td className={`p-3 ${r.low_stock ? 'font-bold text-red-700' : 'text-green-700'}`}>{r.low_stock ? 'Reorder needed' : 'Sufficient'}</td></tr>)}</tbody></table></div></section>
      </>}
    </div>
  </main>;
}
