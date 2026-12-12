import { useEffect, useState } from 'react';
import { DEMO_MODE, explainApiError, managementApi } from '../lib/managementApi.js';

const preview = {
  users: 21, shops: 32, products: 4, orders: 57,
  deliveries: 25, invoices: 44, gross_order_amount: 395000,
};
const fmt = (x) => new Intl.NumberFormat('en-LK').format(Number(x || 0));

export default function ManagerDashboard() {
  const [metrics, setMetrics] = useState(DEMO_MODE ? preview : null);
  const [loading, setLoading] = useState(!DEMO_MODE);
  const [error, setError] = useState('');

  async function reload() {
    if (DEMO_MODE) { setMetrics(preview); return; }
    setLoading(true); setError('');
    try { setMetrics(await managementApi.overview()); }
    catch (e) { setError(explainApiError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { reload(); }, []);

  const cards = [
    ['Registered Shops', 'shops'], ['Total Orders', 'orders'],
    ['Deliveries', 'deliveries'], ['Products', 'products'],
    ['Invoices', 'invoices'], ['System Users', 'users'],
  ];
  return (
    <main className="min-h-screen bg-pivo-background text-pivo-text">
      <header className="border-b border-pivo-border bg-white px-5 py-5 sm:px-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-pivo-red">PIVO Holdings</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Factory Manager Dashboard</h1></div>
          <div className="flex gap-3"><a href="/" className="rounded-lg border px-4 py-2">Homepage</a>
            <a href="/admin/users" className="rounded-lg bg-pivo-red px-4 py-2 font-semibold text-white">Manage Users</a></div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-10">
        {DEMO_MODE && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          DEMO MODE: all figures below are example data, not live Supabase figures.</div>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Business overview</h2>
          <button onClick={reload} className="rounded-lg border border-pivo-border bg-white px-4 py-2 hover:bg-gray-50">Refresh</button></div>
        {loading ? <p>Loading business metrics…</p> : metrics ? <>
          <section aria-label="Key performance indicators" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(([label, key]) => <article key={key} className="rounded-2xl border border-pivo-border bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-pivo-muted">{label}</p>
              <p className="mt-3 text-4xl font-extrabold text-pivo-red">{fmt(metrics[key])}</p>
            </article>)}
          </section>
          <section className="grid gap-5 lg:grid-cols-2">
            <article className="rounded-2xl border border-pivo-border bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">Order value</h2>
              <p className="mt-4 text-3xl font-bold">LKR {fmt(metrics.gross_order_amount)}</p>
              <p className="mt-2 text-sm text-pivo-muted">Sum of recorded order amounts; not collected revenue.</p>
            </article>
            <article className="rounded-2xl border border-pivo-border bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">Quick actions</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <a className="rounded-lg bg-pivo-red px-4 py-2 font-semibold text-white" href="/admin/users">User management</a>
                <a className="rounded-lg border px-4 py-2" href="/products">Product catalogue</a>
              </div>
              <p className="mt-4 text-sm text-pivo-muted">Inventory, payments, and detailed reporting can be connected when their APIs are ready.</p>
            </article>
          </section>
        </> : !error ? <p>No data available.</p> : null}
      </div>
    </main>
  );
}
