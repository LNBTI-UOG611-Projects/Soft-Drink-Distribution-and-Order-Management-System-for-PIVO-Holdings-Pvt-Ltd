
import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useParams,
} from 'react-router-dom';

import Login from './pages/Login';
import apiClient from './services/apiClient';

const roleNames = {
  factory_manager: 'Factory Manager / Owner',
  system_admin: 'System Administrator',
  sales_rep: 'Sales Representative',
  store_manager: 'Store Manager',
  delivery_person: 'Delivery Person',
  shop_owner: 'Shop Owner',
  finance_officer: 'Finance Officer',
};

function Dashboard({ user, onLogout, logoutError }) {
  const { roleSlug } = useParams();
  const assignedRoles = user.roles || [];

  // Prevent navigation to unassigned roles
  if (!assignedRoles.includes(roleSlug)) {
    const fallback = assignedRoles.length
      ? `/dashboard/${assignedRoles[0]}`
      : '/no-role';

    return <Navigate to={fallback} replace />;
  }

  return (
    <main style={{ maxWidth: 900, margin: '50px auto', padding: 24 }}>
      <h1>PIVO Dashboard</h1>

      <p>Welcome, <strong>{user.name}</strong>!</p>
      <p>Email: {user.email}</p>

      <h2>{roleNames[roleSlug] || roleSlug}</h2>

      <p>
        Your role-based dashboard is ready for integration.
      </p>

      <h3>Your Assigned Roles</h3>

      <nav aria-label="Role navigation">
        {assignedRoles.map((role) => (
          <div key={role} style={{ marginBottom: 12 }}>
            <Link to={`/dashboard/${role}`}>
              {roleNames[role] || role}
            </Link>
          </div>
        ))}
      </nav>

      <button type="button" onClick={onLogout}>
        Logout
      </button>

      {logoutError && <p role="alert">{logoutError}</p>}
    </main>
  );
}

function AppRoutes() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logoutError, setLogoutError] = useState('');

  // Restore authentication after refreshing the page
  useEffect(() => {
    let active = true;

    apiClient.get('/api/user')
      .then((response) => {
        if (active) {
          setUser(response.data.user);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLogin = (authenticatedUser) => {
    setUser(authenticatedUser);
    setLogoutError('');
  };

  const handleLogout = async () => {
    setLogoutError('');

    try {
      await apiClient.post('/logout');
      setUser(null);
    } catch {
      setLogoutError('Logout failed. Please try again.');
    }
  };

  if (loading) {
    return <p>Checking authentication...</p>;
  }

  const firstRole = user?.roles?.[0];

  const homePath = firstRole
    ? `/dashboard/${firstRole}`
    : '/no-role';

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={homePath} replace />
          ) : (
            <Login onLogin={handleLogin} />
          )
        }
      />

      <Route
        path="/dashboard/:roleSlug"
        element={
          user ? (
            <Dashboard
              user={user}
              onLogout={handleLogout}
              logoutError={logoutError}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="/no-role"
        element={
          user ? (
            <main style={{ padding: 24 }}>
              <h2>No role assigned</h2>
              <p>Please contact the system administrator.</p>
              <button type="button" onClick={handleLogout}>
                Logout
              </button>
              {logoutError && <p role="alert">{logoutError}</p>}
            </main>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="*"
        element={
          <Navigate
            to={user ? homePath : '/login'}
            replace
          />
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
