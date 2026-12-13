import { useEffect, useMemo, useState } from 'react';
import { DEMO_MODE, explainApiError, managementApi } from '../lib/managementApi.js';

const demo = {
  roles: [{ id: 1, name: 'System Administrator', slug: 'system_admin' }, { id: 2, name: 'Store Manager', slug: 'store_manager' }, { id: 3, name: 'Sales Representative', slug: 'sales_rep' }],
  permissions: [{ id: 1, name: 'View orders', slug: 'view_orders' }, { id: 2, name: 'Approve orders', slug: 'approve_orders' }, { id: 3, name: 'View reports', slug: 'view_reports' }],
  role_permissions: [{ role_id: 1, permission_id: 1 }, { role_id: 1, permission_id: 2 }, { role_id: 1, permission_id: 3 }, { role_id: 2, permission_id: 1 }],
};
const show = (name) => (name || '').replaceAll('_', ' ');
export default function AdminPermissions() {
  const [data, setData] = useState(DEMO_MODE ? demo : null);
  const [roleId, setRoleId] = useState('');
  const [selection, setSelection] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    if (DEMO_MODE) return;
    try { setData(await managementApi.permissions()); setError(''); }
    catch (e) { setError(explainApiError(e)); }
  }
  useEffect(() => { load(); }, []);
  const role = useMemo(() => data?.roles?.find((item) => String(item.id) === roleId), [data, roleId]);
  useEffect(() => {
    if (!data?.roles?.length) return;
    if (!roleId || !data.roles.some((r) => String(r.id) === roleId)) setRoleId(String(data.roles[0].id));
  }, [data, roleId]);
  useEffect(() => {
    if (!data || !roleId) return;
    setSelection(data.role_permissions.filter((p) => String(p.role_id) === roleId).map((p) => p.permission_id));
  }, [data, roleId]);
  function toggle(id) {
    setSelection((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }
  async function save() {
    if (!role || role.slug === 'system_admin') return;
    setSaving(true); setError(''); setNotice('');
    try {
      if (DEMO_MODE) {
        setData((old) => ({ ...old, role_permissions: [
          ...old.role_permissions.filter((r) => r.role_id !== role.id),
          ...selection.map((permission_id) => ({ role_id: role.id, permission_id })),
        ] }));
      } else { await managementApi.updateRolePermissions(role.id, selection); await load(); }
      setNotice('Permission assignments saved.');
    } catch (e) { setError(explainApiError(e)); }
    finally { setSaving(false); }
  }
  return <main className="min-h-screen bg-pivo-background p-5 text-pivo-text sm:p-10">
    <div className="mx-auto max-w-5xl space-y-5">
      <nav className="flex gap-5 text-sm"><a href="/admin/users" className="text-pivo-red underline">Users</a><a href="/admin/audit-logs" className="text-pivo-red underline">Audit logs</a><a href="/manager" className="text-pivo-red underline">Manager reports</a></nav>
      <h1 className="text-3xl font-extrabold">Role & Permission Management</h1>
      <p className="text-sm text-pivo-muted">Assign existing permissions to seeded roles. The system_admin role is protected from changes.</p>
      {DEMO_MODE && <p className="rounded-lg bg-amber-100 p-3 text-amber-900">DEMO MODE — no changes are saved in Supabase.</p>}
      {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
      {notice && <p className="rounded-lg bg-green-100 p-3 text-green-800">{notice}</p>}
      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <label className="block font-semibold">Select role
          <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className="mt-2 block w-full rounded-lg border p-3 sm:w-96">
            {(data?.roles || []).map((r) => <option key={r.id} value={r.id}>{r.name || show(r.slug)}</option>)}
          </select>
        </label>
        {role && <div className="mt-6">
          <h2 className="mb-3 font-bold">Permissions for {role.name || show(role.slug)}</h2>
          <div className="grid gap-3 sm:grid-cols-2">{(data?.permissions || []).map((p) =>
            <label key={p.id} className="flex items-center gap-3 rounded-lg border p-3">
              <input type="checkbox" disabled={role.slug === 'system_admin'} checked={selection.includes(p.id)} onChange={() => toggle(p.id)}/>
              <span><strong>{p.name || show(p.slug)}</strong><span className="block text-xs text-gray-500">{p.slug}</span></span>
            </label>)}</div>
          <button onClick={save} disabled={saving || role.slug === 'system_admin'} className="mt-6 rounded-lg bg-pivo-red px-5 py-3 font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save Permissions'}</button>
        </div>}
        {!data && <p>Loading permission matrix…</p>}
      </section>
    </div>
  </main>;
}
