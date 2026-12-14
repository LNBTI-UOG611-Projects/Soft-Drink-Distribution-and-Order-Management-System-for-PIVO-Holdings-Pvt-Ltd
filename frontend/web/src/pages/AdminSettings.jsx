
import { useEffect, useState } from 'react';
import {
  DEMO_MODE,
  managementApi,
  explainApiError,
} from '../lib/managementApi.js';

const demoSettings = [
  {
    id: 1,
    key: 'dashboard_refresh_minutes',
    value: '10',
    type: 'integer',
    description: 'Dashboard refresh interval',
  },
  {
    id: 2,
    key: 'enable_notifications',
    value: 'true',
    type: 'boolean',
    description: 'Enable application notifications',
  },
];

const emptyForm = {
  key: '',
  value: '',
  type: 'string',
  description: '',
};

export default function AdminSettings() {
  const [settings, setSettings] = useState(
    DEMO_MODE ? demoSettings : []
  );
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadSettings() {
    if (DEMO_MODE) return;

    setLoading(true);
    setError('');

    try {
      const response = await managementApi.settings();
      setSettings(response.data || []);
    } catch (err) {
      setError(explainApiError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEdit(setting) {
    setEditingId(setting.id);
    setForm({
      key: setting.key,
      value: setting.value ?? '',
      type: setting.type,
      description: setting.description ?? '',
    });
    setError('');
    setMessage('');
  }

  async function saveSetting(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const payload = {
        value: form.value || null,
        type: form.type,
        description: form.description || null,
      };

      if (editingId !== null) {
        if (DEMO_MODE) {
          setSettings((previous) =>
            previous.map((setting) =>
              setting.id === editingId
                ? { ...setting, ...payload }
                : setting
            )
          );
        } else {
          await managementApi.updateSetting(editingId, payload);
          await loadSettings();
        }

        setMessage('Setting updated successfully.');
      } else {
        if (DEMO_MODE) {
          if (settings.some((item) => item.key === form.key)) {
            throw new Error('Setting key already exists.');
          }

          setSettings((previous) => [
            ...previous,
            { ...payload, id: Date.now(), key: form.key },
          ]);
        } else {
          await managementApi.createSetting({
            key: form.key,
            ...payload,
          });
          await loadSettings();
        }

        setMessage('Setting created successfully.');
      }

      resetForm();
    } catch (err) {
      setError(explainApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function deleteSetting(id) {
    if (!window.confirm('Delete this setting?')) return;

    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (DEMO_MODE) {
        setSettings((previous) =>
          previous.filter((setting) => setting.id !== id)
        );
      } else {
        await managementApi.deleteSetting(id);
        await loadSettings();
      }

      if (editingId === id) resetForm();
      setMessage('Setting deleted successfully.');
    } catch (err) {
      setError(explainApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-pivo-background p-5 text-pivo-text sm:p-10">
      <div className="mx-auto max-w-6xl space-y-6">

        <header>
          <p className="text-xs font-bold uppercase tracking-widest text-pivo-red">
            PIVO Holdings
          </p>

          <h1 className="text-3xl font-extrabold">
            System Settings
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage non-sensitive application configuration settings.
          </p>

          <nav className="mt-4 flex flex-wrap gap-3 text-sm">
            <a href="/" className="rounded-lg border bg-white p-3">
              Homepage
            </a>
            <a href="/admin/users" className="rounded-lg border bg-white p-3">
              Users
            </a>
            <a href="/admin/permissions" className="rounded-lg border bg-white p-3">
              Permissions
            </a>
            <a href="/admin/audit-logs" className="rounded-lg border bg-white p-3">
              Audit Logs
            </a>
          </nav>
        </header>

        {DEMO_MODE && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
            DEMO MODE — Changes are temporary and are not saved
            to Supabase.
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="rounded-lg bg-green-50 p-4 text-green-800">
            {message}
          </p>
        )}

        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">
            {editingId !== null ? 'Edit Setting' : 'Create New Setting'}
          </h2>

          <form onSubmit={saveSetting} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium">
                Setting Key
                <input
                  className="mt-1 w-full rounded-lg border p-3"
                  value={form.key}
                  onChange={(e) => updateField('key', e.target.value)}
                  pattern="[a-z][a-z0-9_]*"
                  maxLength={100}
                  required
                  disabled={editingId !== null}
                  placeholder="example_setting"
                />
              </label>

              <label className="text-sm font-medium">
                Data Type
                <select
                  className="mt-1 w-full rounded-lg border p-3"
                  value={form.type}
                  onChange={(e) => updateField('type', e.target.value)}
                >
                  <option value="string">String</option>
                  <option value="integer">Integer</option>
                  <option value="boolean">Boolean</option>
                </select>
              </label>
            </div>

            <label className="block text-sm font-medium">
              Value
              <input
                className="mt-1 w-full rounded-lg border p-3"
                value={form.value}
                onChange={(e) => updateField('value', e.target.value)}
                maxLength={2000}
                placeholder="Setting value"
              />
            </label>

            <label className="block text-sm font-medium">
              Description
              <textarea
                className="mt-1 w-full rounded-lg border p-3"
                rows={3}
                maxLength={255}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe this setting"
              />
            </label>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-pivo-red px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {loading
                  ? 'Saving...'
                  : editingId !== null
                  ? 'Update Setting'
                  : 'Create Setting'}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-5 py-3"
              >
                Clear
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">
            Existing Settings
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-3">Key</th>
                  <th className="p-3">Value</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {settings.map((setting) => (
                  <tr key={setting.id} className="border-b">
                    <td className="p-3 font-semibold">
                      {setting.key}
                    </td>
                    <td className="p-3">{setting.value ?? '—'}</td>
                    <td className="p-3">{setting.type}</td>
                    <td className="p-3">{setting.description}</td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(setting)}
                          disabled={loading}
                          className="rounded-lg border px-3 py-2"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSetting(setting.id)}
                          disabled={loading}
                          className="rounded-lg bg-red-600 px-3 py-2 text-white"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {settings.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-5 text-center text-gray-500"
                    >
                      No settings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
