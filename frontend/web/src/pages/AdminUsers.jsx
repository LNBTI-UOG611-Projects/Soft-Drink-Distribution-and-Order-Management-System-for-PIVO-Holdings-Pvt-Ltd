import { useEffect, useMemo, useState } from 'react';
import { DEMO_MODE, explainApiError, managementApi } from '../lib/managementApi.js';

const initialDemoRoles = [
  { id: 1, slug: 'system_admin' }, { id: 2, slug: 'factory_manager' },
  { id: 3, slug: 'sales_representative' }, { id: 4, slug: 'shop_owner' },
  { id: 5, slug: 'store_manager' }, { id: 6, slug: 'delivery_person' },
  { id: 7, slug: 'finance_officer' },
];
const initialDemoUsers = [
  { id: 1, name: 'Demo Administrator', email: 'admin@example.test', status: 'active', roles: [{ id: 1, slug: 'system_admin' }] },
  { id: 2, name: 'Demo Shop Owner', email: 'shop@example.test', status: 'active', roles: [{ id: 4, slug: 'shop_owner' }] },
];
const blank = { name: '', email: '', password: '', status: 'active', role_ids: [] };
const title = (slug) => slug.replaceAll('_', ' ').replace(/\b\w/g, (m) => m.toUpperCase());

export default function AdminUsers() {
  const [users, setUsers] = useState(DEMO_MODE ? initialDemoUsers : []);
  const [roles, setRoles] = useState(DEMO_MODE ? initialDemoRoles : []);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(!DEMO_MODE);
  const [saving, setSaving] = useState(false);

  async function load() {
    if (DEMO_MODE) return;
    setLoading(true); setError('');
    try {
      const [u, r] = await Promise.all([managementApi.users(), managementApi.roles()]);
      setUsers(u.data || []); setRoles(r.roles || []);
    } catch (e) { setError(explainApiError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase())), [users, search]);
  function reset() { setEditing(null); setForm({ ...blank, role_ids: [] }); }
  function edit(u) {
    setEditing(u.id);
    setForm({ name: u.name, email: u.email, password: '', status: u.status, role_ids: (u.roles || []).map((r) => r.id) });
    setError(''); setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function toggleRole(id) { setForm((v) => ({ ...v, role_ids: v.role_ids.includes(id) ? v.role_ids.filter((x) => x !== id) : [...v.role_ids, id] })); }

  async function save(e) {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      const payload = { ...form, name: form.name.trim(), email: form.email.trim().toLowerCase() };
      if (editing && !payload.password) delete payload.password;
      if (DEMO_MODE) {
        if (!editing && payload.password.length < 8) throw new Error('Password must contain at least 8 characters.');
        if (users.some((u) => u.email === payload.email && u.id !== editing)) throw new Error('Email already exists.');
        const converted = { ...payload, id: editing || Math.max(0, ...users.map((u) => u.id)) + 1,
          roles: roles.filter((r) => payload.role_ids.includes(r.id)) };
        delete converted.password;
        setUsers((previous) => editing ? previous.map((u) => u.id === editing ? converted : u) : [...previous, converted]);
      } else {
        if (editing) await managementApi.updateUser(editing, payload);
        else await managementApi.createUser(payload);
        await load();
      }
      reset(); setNotice(editing ? 'User updated.' : 'User created.');
    } catch (err) { setError(explainApiError(err)); }
    finally { setSaving(false); }
  }
  async function remove(u) {
    if (!window.confirm(`Permanently delete ${u.name}? Users linked to orders or audit records cannot be deleted. Consider deactivating instead.`)) return;
    setError(''); setNotice('');
    try {
      if (DEMO_MODE) setUsers((previous) => previous.filter((x) => x.id !== u.id));
      else { await managementApi.deleteUser(u.id); await load(); }
      if (editing === u.id) reset();
      setNotice('User deleted.');
    } catch (err) { setError(explainApiError(err)); }
  }
  return (
    <main className="min-h-screen bg-pivo-background px-4 py-8 text-pivo-text sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-widest text-pivo-red">PIVO System Administration</p>
            <h1 className="mt-2 text-3xl font-extrabold">User Management</h1>
            <p className="mt-1 text-pivo-muted">Create, view, update and delete user accounts, and assign roles.</p></div>
          <div className="flex gap-3"><a className="rounded-lg border bg-white px-4 py-2" href="/">Homepage</a>
            <a className="rounded-lg bg-pivo-red px-4 py-2 text-white" href="/manager">Manager Dashboard</a></div>
        </header>
        {DEMO_MODE && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">DEMO MODE: changes are local to this page and do not update Supabase. Use sample data only.</div>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-green-50 p-4 text-green-700">{notice}</p>}
        <form onSubmit={save} className="rounded-2xl border border-pivo-border bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">{editing ? 'Edit user' : 'Create user'}</h2>
            {editing && <button type="button" className="text-pivo-red underline" onClick={reset}>Cancel edit</button>}</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Full name
              <input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 p-3" /></label>
            <label className="text-sm font-semibold">Email
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 p-3" /></label>
            <label className="text-sm font-semibold">Password {editing && '(leave blank to keep current)'}
              <input required={!editing} type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 p-3" /></label>
            <label className="text-sm font-semibold">Status
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 p-3">
                <option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          </div>
          <fieldset className="mt-5"><legend className="text-sm font-bold">Assigned roles</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {roles.map((r) => <label key={r.id} className="flex items-center gap-2 rounded-lg border border-gray-200 p-3 text-sm">
                <input type="checkbox" checked={form.role_ids.includes(r.id)} onChange={() => toggleRole(r.id)} /> {title(r.slug)}</label>)}
            </div></fieldset>
          <button disabled={saving} className="mt-6 rounded-lg bg-pivo-red px-6 py-3 font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : editing ? 'Update User' : 'Create User'}</button>
        </form>
        <section className="rounded-2xl border border-pivo-border bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Users ({shown.length})</h2>
            <input aria-label="Search users" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 p-3 sm:w-72" /></div>
          {loading ? <p>Loading users…</p> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b bg-gray-50"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Roles</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
            <tbody>{shown.map((u) => <tr key={u.id} className="border-b"><td className="p-3 font-semibold">{u.name}</td>
              <td className="p-3">{u.email}</td><td className="p-3">{(u.roles || []).map((r) => title(r.slug)).join(', ') || 'None'}</td>
              <td className="p-3">{u.status}</td><td className="flex gap-3 p-3">
                <button className="font-semibold text-pivo-red underline" onClick={() => edit(u)}>Edit</button>
                <button className="font-semibold text-red-700 underline" onClick={() => remove(u)}>Delete</button>
              </td></tr>)}</tbody></table>{shown.length === 0 && <p className="p-5 text-pivo-muted">No users found.</p>}</div>}
        </section>
      </div>
    </main>
  );
}
