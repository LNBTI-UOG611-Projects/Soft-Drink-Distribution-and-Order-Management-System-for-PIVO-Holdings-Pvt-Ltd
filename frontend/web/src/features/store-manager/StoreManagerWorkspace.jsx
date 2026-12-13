import { useEffect, useState } from 'react';

import DashboardLayout from '../store-finance-shared/components/DashboardLayout';
import StoreDashboard from './pages/StoreDashboard';
import ProductManagement from './pages/ProductManagement';
import InventoryManagement from './pages/InventoryManagement';
import { getProducts } from './services/productService';

const navigation = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'products', label: 'Products' },
  { id: 'inventory', label: 'Inventory' },
];

export default function StoreManagerWorkspace({
  userName,
  onLogout,
  isDemo = false,
}) {
  const [activePage, setActivePage] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isDemo) return;

    let cancelled = false;

    async function loadProducts() {
      try {
        const data = await getProducts();

        if (!cancelled) {
          setProducts(data);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load products. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [isDemo]);

  async function refreshProducts() {
    const data = await getProducts();
    setProducts(data);
  }

  if (!isDemo) {
    return (
      <p role="alert" className="p-6 text-slate-800">
        Store Manager workspace is awaiting live API integration.
      </p>
    );
  }

  return (
    <DashboardLayout
      role="Store Manager"
      navigation={navigation}
      activePage={activePage}
      onNavigate={setActivePage}
      userName={userName}
      onLogout={onLogout}
      isDemo={isDemo}
    >

      {loading ? (
        <p role="status" className="rounded-lg bg-white p-5">
          Loading products...
        </p>
      ) : error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-5 text-red-900"
        >
          {error}
        </p>
      ) : activePage === 'dashboard' ? (
        <StoreDashboard
          products={products}
          onNavigate={setActivePage}
        />
      ) : activePage === 'products' ? (
        <ProductManagement
          products={products}
          onProductsChanged={refreshProducts}
        />
      ) : (
        <InventoryManagement products={products} />
      )}

    </DashboardLayout>
  );
}
