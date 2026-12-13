import { useEffect, useState } from 'react';
import { DEMO_MODE, explainApiError, managementApi } from '../lib/managementApi.js';
const preview = [
  { id: 1, action: 'user_created', actor_name: 'Demo Administrator', entity_type: 'user', entity_id: 10, created_at: '2026-12-13 08:30:00' },
  { id: 2, action: 'role_permissions_updated', actor_name: 'Demo Administrator', entity_type: 'role', entity_id: 3, created_at: '2026-12-13 09:00:00' },
];
export default function AdminAuditLogs() {
  const [items, setItems] = useState(DEMO_MODE ? preview : []);
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function load() {
    if (DEMO_MODE) return;
    setLoading(true); setError('');
    try { setItems((await managementApi.auditLogs({ action: action || undefined, from: from || undefined, to: to || undefined })).data || []); }
    catch (e) { setError(explainApiError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  const shown = DEMO_MODE ? items.filter((r) => (!action || r.action.includes(action)) && (!from || r.created_at.slice(0, 10) >= from) && (!to || r.created_at.slice(0, 10) <= to)) : items;
  return <main className="min-h-screen bg-pivo-background p-5 text-pivo-text sm:p-10">
    <div className="mx-auto max-w-6xl space-y-5">
      <nav className="flex gap-5 text-sm"><a href="/admin/users" className="text-pivo-red underline">Users</a><a href="/admin/permissions" className="text-pivo-red underline">Permissions</a><a href="/manager" className="text-pivo-red underline">Reports</a></nav>
      <h1 className="text-3xl font-extrabold">System Audit Logs</h1>
      <p className="text-sm text-pivo-muted">Recent 100 activities. Read-only; only authorized system administrators can view these records.</p>
      {DEMO_MODE && <p className="rounded-lg bg-amber-100 p-3 text-amber-900">DEMO MODE — example events, not database audit records.</p>}
      {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
        <label className="text-sm">Action<input value={action} onChange={(e) => setAction(e.target.value)} placeholder="e.g. user_created" className="mt-1 block rounded-lg border p-2"/></label>
        <label className="text-sm">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block rounded-lg border p-2"/></label>
        <label className="text-sm">To<input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="mt-1 block rounded-lg border p-2"/></label>
        <button onClick={load} disabled={loading} className="rounded-lg bg-pivo-red px-5 py-2 font-semibold text-white disabled:opacity-50">{loading ? 'Loading…' : 'Apply filters'}</button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-white p-4"><table className="w-full min-w-[650px] text-left text-sm">
        <thead><tr className="border-b bg-gray-50"><th className="p-3">Date</th><th className="p-3">User</th><th className="p-3">Action</th><th className="p-3">Entity</th></tr></thead>
        <tbody>{shown.map((r) => <tr key={r.id} className="border-b"><td className="p-3">{r.created_at}</td><td className="p-3">{r.actor_name || `User #${r.user_id ?? '-'}`}</td><td className="p-3">{r.action}</td><td className="p-3">{r.entity_type || '-'} #{r.entity_id ?? '-'}</td></tr>)}</tbody></table>
        {!loading && shown.length === 0 && <p className="p-4 text-gray-500">No audit events found.</p>}
      </div>
    </div>
  </main>;
}
