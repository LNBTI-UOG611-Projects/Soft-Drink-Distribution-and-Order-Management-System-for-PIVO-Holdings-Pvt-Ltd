
import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { demoProducts } from '../data/shopOwnerDemo.js';

const LIVE = import.meta.env.VITE_SHOP_OWNER_MODE === 'api';
const STORAGE_KEY = 'pivo-dev02-demo-orders-v1';

// Illustrative prices only. NOT approved PIVO prices.
const demoPrices = [125.5, 140, 115, 135];

const sampleProducts = demoProducts.map((p, i) => ({
  ...p,
  product_name: p.name,
  unit_price: demoPrices[i],
}));

const rupees = value =>
  `Rs. ${Number(value || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function readDemoOrders() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function apiError(error) {
  if (error.response?.status === 401) {
    return 'Login required. Authenticated API mode needs the Laravel login session.';
  }
  if (error.response?.status === 403) {
    return 'Access denied. A Shop Owner account is required.';
  }

  const errors = error.response?.data?.errors;
  if (errors) return Object.values(errors).flat().join(' ');

  return error.response?.data?.message || error.message;
}

export default function ShopOwnerOrders() {
  const [products, setProducts] = useState(LIVE ? [] : sampleProducts);
  const [shops, setShops] = useState(
    LIVE ? [] : [{ id: 'demo', shop_name: 'Demo Shop' }]
  );
  const [shopId, setShopId] = useState(LIVE ? '' : 'demo');
  const [orders, setOrders] = useState(
    LIVE ? [] : readDemoOrders()
  );

  const [quantities, setQuantities] = useState({});
  const [remarks, setRemarks] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editQuantities, setEditQuantities] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function refreshOrders() {
    const response = await api.get('/api/shop-owner/orders');
    setOrders(response.data.data);
  }

  useEffect(() => {
    if (!LIVE) return;

    let active = true;

    async function load() {
      try {
        const [bootstrap, history] = await Promise.all([
          api.get('/api/shop-owner/bootstrap'),
          api.get('/api/shop-owner/orders'),
        ]);

        if (!active) return;

        const data = bootstrap.data.data;
        setProducts(data.products);
        setShops(data.shops);
        setShopId(data.shops[0]?.id ?? '');
        setOrders(history.data.data);
      } catch (err) {
        if (active) setError(apiError(err));
      }
    }

    load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!LIVE) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    }
  }, [orders]);

  const selectedItems = products
    .filter(p => Number(quantities[p.id]) > 0)
    .map(p => ({
      product: p,
      quantity: Number(quantities[p.id]),
    }));

  const totalCents = selectedItems.reduce(
    (sum, item) =>
      sum + Math.round(Number(item.product.unit_price) * 100)
        * item.quantity,
    0
  );

  function clearMessages() {
    setError('');
    setSuccess('');
  }

  async function placeOrder() {
    clearMessages();

    if (!selectedItems.length || !shopId) {
      setError('Select a shop and at least one product.');
      return;
    }

    setBusy(true);

    try {
      if (LIVE) {
        await api.post('/api/shop-owner/orders', {
          shop_id: Number(shopId),
          remarks,
          items: selectedItems.map(({ product, quantity }) => ({
            product_id: Number(product.id),
            quantity_ordered: quantity,
          })),
        });

        await refreshOrders();
        setSuccess('Order saved through Laravel API.');
      } else {
        const newOrder = {
          id: `DEMO-${Date.now()}`,
          order_date: new Date().toISOString(),
          status: 'pending',
          order_type: 'online',
          remarks,
          total_amount: (totalCents / 100).toFixed(2),
          items: selectedItems.map(({ product, quantity }, i) => ({
            id: Date.now() + i,
            product_id: product.id,
            quantity_ordered: quantity,
            unit_price: product.unit_price,
            subtotal: (
              Math.round(Number(product.unit_price) * 100)
              * quantity / 100
            ).toFixed(2),
            product: { product_name: product.product_name },
          })),
        };

        setOrders(previous => [newOrder, ...previous]);
        setSuccess('Demo order saved in this browser.');
      }

      setQuantities({});
      setRemarks('');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  function startEdit(order) {
    clearMessages();
    setEditingId(order.id);
    setEditQuantities(
      Object.fromEntries(
        order.items.map(item => [
          item.id,
          item.quantity_ordered,
        ])
      )
    );
  }

  async function saveEdit(order) {
    clearMessages();

    const items = order.items.map(item => ({
      id: item.id,
      quantity_ordered: Number(editQuantities[item.id]),
    }));

    if (items.some(item =>
      !Number.isInteger(item.quantity_ordered)
      || item.quantity_ordered < 1
      || item.quantity_ordered > 10000
    )) {
      setError('Each quantity must be between 1 and 10000.');
      return;
    }

    setBusy(true);

    try {
      if (LIVE) {
        await api.patch(`/api/shop-owner/orders/${order.id}`, {
          items,
        });
        await refreshOrders();
        setSuccess('Order updated through Laravel API.');
      } else {
        setOrders(previous => previous.map(existing => {
          if (existing.id !== order.id) return existing;

          const updatedItems = existing.items.map(item => {
            const quantity = Number(editQuantities[item.id]);
            return {
              ...item,
              quantity_ordered: quantity,
              subtotal: (
                Math.round(Number(item.unit_price) * 100)
                * quantity / 100
              ).toFixed(2),
            };
          });

          const cents = updatedItems.reduce(
            (sum, item) =>
              sum + Math.round(Number(item.subtotal) * 100),
            0
          );

          return {
            ...existing,
            items: updatedItems,
            total_amount: (cents / 100).toFixed(2),
          };
        }));

        setSuccess('Demo order updated.');
      }

      setEditingId(null);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function cancelOrder(order) {
    clearMessages();

    if (!window.confirm(`Cancel order ${order.id}?`)) return;

    setBusy(true);

    try {
      if (LIVE) {
        await api.patch(
          `/api/shop-owner/orders/${order.id}/cancel`
        );
        await refreshOrders();
        setSuccess('Order cancelled through Laravel API.');
      } else {
        setOrders(previous => previous.map(item =>
          item.id === order.id
            ? { ...item, status: 'cancelled' }
            : item
        ));
        setSuccess('Demo order cancelled.');
      }
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Order Management</h1>
        <p className="mt-2 text-sm text-gray-600">
          Place orders, view history, update quantities and
          cancel pending orders.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {LIVE
          ? 'AUTHENTICATED API MODE: Records are loaded from Laravel. Database destination depends on Laravel configuration.'
          : 'LOCAL DEMO MODE: Prices are illustrative. Orders are saved only in this browser, NOT in Supabase.'}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {success}
        </p>
      )}

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">Place an Order</h2>

        <label className="mb-4 block text-sm font-medium">
          Shop
          <select
            className="mt-2 w-full rounded-lg border p-3"
            value={shopId}
            onChange={e => setShopId(e.target.value)}
          >
            <option value="">Select shop</option>
            {shops.map(shop => (
              <option key={shop.id} value={shop.id}>
                {shop.shop_name}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-3">
          {products.map(product => (
            <div
              key={product.id}
              className="flex items-center justify-between gap-3 rounded-xl border p-3"
            >
              <div>
                <strong className="block text-sm">
                  {product.product_name}
                </strong>
                <span className="text-sm text-gray-600">
                  {rupees(product.unit_price)}
                </span>
              </div>

              <input
                aria-label={`Quantity for ${product.product_name}`}
                type="number"
                min="0"
                max="10000"
                step="1"
                value={quantities[product.id] ?? 0}
                onChange={e => setQuantities(previous => ({
                  ...previous,
                  [product.id]: e.target.value,
                }))}
                className="w-24 rounded-lg border p-2"
              />
            </div>
          ))}
          {!products.length && (
            <p className="text-sm text-gray-600">
              No products available.
            </p>
          )}
        </div>

        <label className="mt-4 block text-sm font-medium">
          Remarks (optional)
          <textarea
            className="mt-2 w-full rounded-lg border p-3"
            rows="2"
            maxLength="1000"
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
          />
        </label>

        <div className="mt-4 flex items-center justify-between gap-3">
          <strong>Estimated Total: {rupees(totalCents / 100)}</strong>
          <button
            type="button"
            disabled={busy || !selectedItems.length || !shopId}
            onClick={placeOrder}
            className="rounded-lg bg-pivo-red px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Saving...' : 'Place Order'}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">My Order History</h2>

        {!orders.length && (
          <p className="text-sm text-gray-600">
            No orders found.
          </p>
        )}

        <div className="space-y-4">
          {orders.map(order => (
            <article key={order.id} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>Order #{order.id}</strong>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-sm">
                  {order.status}
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-600">
                {new Date(order.order_date).toLocaleString('en-LK')}
              </p>

              <div className="mt-3 space-y-2">
                {order.items.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span>
                      {item.product?.product_name
                        || `Product #${item.product_id}`}
                    </span>

                    {editingId === order.id ? (
                      <input
                        aria-label={`Edit quantity for item ${item.id}`}
                        type="number"
                        min="1"
                        max="10000"
                        step="1"
                        value={editQuantities[item.id] ?? 1}
                        onChange={e => setEditQuantities(prev => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))}
                        className="w-24 rounded-lg border p-2"
                      />
                    ) : (
                      <span>Qty: {item.quantity_ordered}</span>
                    )}
                  </div>
                ))}
              </div>

              <p className="mt-3 font-bold">
                Total: {rupees(order.total_amount)}
              </p>

              {order.remarks && (
                <p className="mt-2 text-sm text-gray-600">
                  Remarks: {order.remarks}
                </p>
              )}

              {order.status === 'pending' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {editingId === order.id ? (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => saveEdit(order)}
                        className="rounded-lg bg-pivo-red px-4 py-2 text-sm text-white"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border px-4 py-2 text-sm"
                      >
                        Back
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEdit(order)}
                        className="rounded-lg border px-4 py-2 text-sm"
                      >
                        Edit Quantities
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => cancelOrder(order)}
                        className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700"
                      >
                        Cancel Order
                      </button>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
