
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import ManagerDashboard from './pages/ManagerDashboard.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminPermissions from './pages/AdminPermissions.jsx';
import AdminAuditLogs from './pages/AdminAuditLogs.jsx';
import AdminSettings from './pages/AdminSettings.jsx';

function ComingSoon({ title, description }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-3xl font-bold text-pivo-red">
        {title}
      </h1>

      <p className="text-pivo-muted">
        {description}
      </p>

      <a
        href="/"
        className="rounded-full bg-pivo-red px-6 py-3 font-semibold text-white hover:bg-pivo-dark"
      >
        Back to Homepage
      </a>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route
          path="/login"
          element={
            <ComingSoon
              title="PIVO Sign In"
              description="Login page integration is in progress."
            />
          }
        />

        <Route
          path="/signup"
          element={
            <ComingSoon
              title="Shop Registration"
              description="Shop registration is coming soon."
            />
          }
        />

        <Route
          path="/products"
          element={
            <ComingSoon
              title="PIVO Products"
              description="Product catalogue integration is in progress."
            />
          }
        />

        <Route
          path="/dashboard"
          element={
            <ComingSoon
              title="PIVO Dashboard"
              description="Dashboard and role-based access integration is in progress."
            />
          }
        />

        <Route path="/manager" element={<ManagerDashboard />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/permissions" element={<AdminPermissions />} />
        <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />


        <Route path="/admin/settings" element={<AdminSettings />} />
      
      </Routes>
    </BrowserRouter>
  );
}
