import axios from 'axios';

// Uses the Vite /api and /sanctum proxies in this repository.
// Never put database credentials or service-role keys in the browser.
const http = axios.create({
  baseURL: '/',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
});

async function csrf() {
  await http.get('/sanctum/csrf-cookie');
}

export const managementApi = {
  users: async () => (await http.get('/api/admin/users')).data,
  roles: async () => (await http.get('/api/admin/roles')).data,
  createUser: async (payload) => {
    await csrf();
    return (await http.post('/api/admin/users', payload)).data;
  },
  updateUser: async (id, payload) => {
    await csrf();
    return (await http.put(`/api/admin/users/${id}`, payload)).data;
  },
  deleteUser: async (id) => {
    await csrf();
    return (await http.delete(`/api/admin/users/${id}`)).data;
  },
  overview: async () => (await http.get('/api/manager/overview')).data,
};

export function explainApiError(error) {
  if (error.response?.status === 401) return 'Please sign in first.';
  if (error.response?.status === 403) return 'You do not have permission for this module.';
  if (error.response?.status === 419) return 'Session expired. Please refresh and sign in again.';
  if (error.response?.data?.errors) return Object.values(error.response.data.errors).flat().join(' ');
  return error.response?.data?.message || error.message || 'Request failed.';
}

export const DEMO_MODE = import.meta.env.DEV && import.meta.env.VITE_PIVO_DEMO_MODE !== 'false';
