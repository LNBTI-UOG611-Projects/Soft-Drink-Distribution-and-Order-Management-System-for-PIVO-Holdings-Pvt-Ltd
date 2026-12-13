import { useEffect, useState } from 'react';

import DashboardLayout from '../store-finance-shared/components/DashboardLayout';

import FinanceDashboard from './pages/FinanceDashboard';
import InvoiceMonitoring from './pages/InvoiceMonitoring';

import { getInvoices } from './services/financeService';

const navigation = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'invoices', label: 'Invoices' },
];

export default function FinanceOfficerWorkspace({
  userName,
  onLogout,
  isDemo = false,
}) {
  const [activePage, setActivePage] =
    useState('dashboard');

  const [invoiceFilter, setInvoiceFilter] =
    useState('all');

  const [navigationVersion, setNavigationVersion] =
    useState(0);

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isDemo) return;

    let cancelled = false;

    async function loadInvoices() {
      try {
        const records = await getInvoices();

        if (!cancelled) {
          setInvoices(records);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load invoice records.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInvoices();

    return () => {
      cancelled = true;
    };
  }, [isDemo]);

  function navigate(page, filter = 'all') {
    setInvoiceFilter(filter);
    setActivePage(page);

    setNavigationVersion(
      (previous) => previous + 1
    );
  }

  if (!isDemo) {
    return (
      <p role="alert" className="p-6 text-slate-800">
        Finance Officer workspace is awaiting
        live API integration.
      </p>
    );
  }

  return (
    <DashboardLayout
      role="Finance Officer"
      navigation={navigation}
      activePage={activePage}
      onNavigate={navigate}
      userName={userName}
      onLogout={onLogout}
      isDemo={isDemo}
    >

      {loading ? (
        <p role="status" className="rounded-lg bg-white p-5">
          Loading invoices...
        </p>
      ) : error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-5 text-red-900"
        >
          {error}
        </p>
      ) : activePage === 'dashboard' ? (
        <FinanceDashboard
          invoices={invoices}
          onNavigate={navigate}
        />
      ) : (
        <InvoiceMonitoring
          key={navigationVersion}
          invoices={invoices}
          initialFilter={invoiceFilter}
        />
      )}

    </DashboardLayout>
  );
}
