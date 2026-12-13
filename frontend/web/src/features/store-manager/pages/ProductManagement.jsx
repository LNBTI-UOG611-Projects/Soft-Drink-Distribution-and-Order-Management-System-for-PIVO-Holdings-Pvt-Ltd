import { useState } from 'react';

import StatCard from '../../store-finance-shared/components/StatCard';
import StatusBadge from '../../store-finance-shared/components/StatusBadge';
import ProductForm from '../components/ProductForm';

import {
  createProduct,
  updateProduct,
  updateProductStatus,
} from '../services/productService';

const currency = new Intl.NumberFormat('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const actionStyle =
  'rounded-md border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800';

export default function ProductManagement({
  products,
  onProductsChanged,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formMode, setFormMode] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  const activeCount = products.filter(
    (product) => product.status === 'active'
  ).length;

  const filteredProducts = products
    .filter((product) => {
      const matchesSearch = product.product_name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesStatus =
        statusFilter === 'all' ||
        product.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) =>
      a.product_name.localeCompare(b.product_name)
    );

  function openCreateForm() {
    setSelectedProduct(null);
    setFormMode('create');
    setMessage('');
    setError('');
    setConfirmation(null);
  }

  function openEditForm(product) {
    setSelectedProduct(product);
    setFormMode('edit');
    setMessage('');
    setError('');
    setConfirmation(null);
  }

  function closeForm() {
    setFormMode(null);
    setSelectedProduct(null);
  }

  async function handleSave(values) {
    if (formMode === 'edit') {
      await updateProduct(selectedProduct.id, values);
      await onProductsChanged();
      setMessage('Product updated successfully.');
    } else {
      await createProduct(values);
      await onProductsChanged();
      setMessage('Product registered successfully.');
    }

    setSearch('');
    setStatusFilter('all');

    closeForm();
  }

  function requestStatusChange(product) {
    setMessage('');
    setError('');

    setConfirmation({
      product,
      nextStatus:
        product.status === 'active' ? 'inactive' : 'active',
    });
  }

  async function confirmStatusChange() {
    if (!confirmation || processing) return;

    setProcessing(true);
    setError('');

    try {
      await updateProductStatus(
        confirmation.product.id,
        confirmation.nextStatus
      );

      await onProductsChanged();

      setMessage(
        confirmation.nextStatus === 'active'
          ? 'Product reactivated successfully.'
          : 'Product deactivated successfully.'
      );

      setConfirmation(null);
    } catch (error) {
      setError(
        error.message || 'Unable to update product status.'
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <section className="space-y-6">

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            Product Management
          </h1>

          <p className="mt-2 text-slate-600">
            Register and manage beverage products.
          </p>
        </div>

        {!formMode && (
          <button
            type="button"
            onClick={openCreateForm}
            disabled={processing}
            className="rounded-lg bg-green-800 px-5 py-3 text-sm font-semibold text-white hover:bg-green-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            + Add product
          </button>
        )}

      </div>

      {message && (
        <p
          role="status"
          className="rounded-lg border border-green-300 bg-green-50 p-4 text-sm font-medium text-green-900"
        >
          ✓ {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          {error}
        </p>
      )}

      {formMode ? (
        <ProductForm
          key={selectedProduct?.id ?? 'new'}
          product={selectedProduct}
          products={products}
          onSave={handleSave}
          onCancel={closeForm}
        />
      ) : (
        <>

          <div className="grid gap-4 sm:grid-cols-3">

            <StatCard
              label="Total products"
              value={products.length}
            />

            <StatCard
              label="Active products"
              value={activeCount}
              tone="success"
            />

            <StatCard
              label="Inactive products"
              value={products.length - activeCount}
            />

          </div>

          {confirmation && (
            <section
              aria-labelledby="confirmation-title"
              className="rounded-xl border border-amber-400 bg-amber-50 p-5"
            >

              <h2
                id="confirmation-title"
                className="font-semibold text-amber-950"
              >
                Confirm product status change
              </h2>

              <p className="mt-2 text-sm text-amber-950">
                Are you sure you want to{' '}
                {confirmation.nextStatus === 'active'
                  ? 'reactivate'
                  : 'deactivate'}{' '}
                <strong>
                  {confirmation.product.product_name}
                </strong>
                ?
              </p>

              <p className="mt-2 text-sm text-amber-950">
                Existing inventory and historical records
                will be preserved.
              </p>

              <div className="mt-4 flex flex-wrap gap-3">

                <button
                  type="button"
                  disabled={processing}
                  onClick={confirmStatusChange}
                  className="rounded-lg bg-green-800 px-4 py-2 text-sm font-semibold text-white hover:bg-green-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                >
                  {processing ? 'Updating...' : 'Confirm'}
                </button>

                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setConfirmation(null)}
                  className={`${actionStyle} border-slate-400 bg-white text-slate-800`}
                >
                  Cancel
                </button>

              </div>

            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex flex-wrap items-end gap-4">

              <div className="min-w-0 flex-1">

                <label
                  htmlFor="product-search"
                  className="text-sm font-medium"
                >
                  Search products
                </label>

                <input
                  id="product-search"
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search by product name"
                  className="mt-2 w-full rounded-lg border border-slate-400 px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                />

              </div>

              <div>

                <label
                  htmlFor="product-status-filter"
                  className="text-sm font-medium"
                >
                  Product status
                </label>

                <select
                  id="product-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  className="mt-2 block rounded-lg border border-slate-400 bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>

              </div>

              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
                className={`${actionStyle} border-slate-400 text-slate-700 hover:bg-slate-100`}
              >
                Clear filters
              </button>

            </div>

            {filteredProducts.length === 0 ? (
              <p
                role="status"
                className="mt-6 rounded-lg bg-slate-50 p-6 text-center text-slate-600"
              >
                No products match your search or filters.
              </p>
            ) : (
              <div className="mt-6 overflow-x-auto">

                <table className="w-full min-w-[650px] text-left text-sm">

                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">

                    <tr>
                      <th scope="col" className="p-3">
                        Product
                      </th>
                      <th scope="col" className="p-3">
                        Unit price (LKR)
                      </th>
                      <th scope="col" className="p-3">
                        Status
                      </th>
                      <th scope="col" className="p-3">
                        Actions
                      </th>
                    </tr>

                  </thead>

                  <tbody className="divide-y divide-slate-200">

                    {filteredProducts.map((product) => (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50"
                      >

                        <th scope="row" className="p-3 text-left">

                          <p className="font-semibold">
                            {product.product_name}
                          </p>

                          <p className="mt-1 max-w-xs break-words text-xs font-normal text-slate-600">
                            {product.description ||
                              'No description'}
                          </p>

                        </th>

                        <td className="p-3 tabular-nums">
                          {currency.format(product.unit_price)}
                        </td>

                        <td className="p-3">
                          <StatusBadge status={product.status} />
                        </td>

                        <td className="p-3">

                          <div className="flex flex-wrap gap-2">

                            <button
                              type="button"
                              disabled={processing}
                              onClick={() => openEditForm(product)}
                              aria-label={`Edit ${product.product_name}`}
                              className={`${actionStyle} border-green-700 text-green-900 hover:bg-green-50`}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={processing}
                              onClick={() =>
                                requestStatusChange(product)
                              }
                              aria-label={`${
                                product.status === 'active'
                                  ? 'Deactivate'
                                  : 'Reactivate'
                              } ${product.product_name}`}
                              className={`${actionStyle} ${
                                product.status === 'active'
                                  ? 'border-red-700 text-red-800 hover:bg-red-50'
                                  : 'border-green-700 text-green-900 hover:bg-green-50'
                              }`}
                            >
                              {product.status === 'active'
                                ? 'Deactivate'
                                : 'Reactivate'}
                            </button>

                          </div>

                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>
            )}

            <p
              aria-live="polite"
              className="mt-4 text-sm text-slate-600"
            >
              Showing {filteredProducts.length} of{' '}
              {products.length} products
            </p>

          </section>

        </>
      )}

    </section>
  );
}
