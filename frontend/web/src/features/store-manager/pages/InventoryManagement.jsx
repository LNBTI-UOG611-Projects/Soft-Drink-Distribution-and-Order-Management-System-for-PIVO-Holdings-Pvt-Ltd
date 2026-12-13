import { useState } from 'react';

import StatCard from '../../store-finance-shared/components/StatCard';
import StatusBadge from '../../store-finance-shared/components/StatusBadge';

import {
  getAvailableStock,
  getStockStatus,
} from '../services/productService';

import {
  getInventorySummary,
  filterInventory,
} from '../services/inventoryService';

const inputStyle =
  'mt-2 w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800';

function formatQuantity(value) {
  return Number.isInteger(value) && value >= 0
    ? value.toLocaleString()
    : 'Unknown';
}

export default function InventoryManagement({
  products,
}) {
  const [search, setSearch] = useState('');
  const [stockStatus, setStockStatus] = useState('all');
  const [productStatus, setProductStatus] = useState('all');

  const summary = getInventorySummary(products);

  const filteredProducts = filterInventory(products, {
    search,
    stockStatus,
    productStatus,
  });

  function clearFilters() {
    setSearch('');
    setStockStatus('all');
    setProductStatus('all');
  }

  return (
    <section className="space-y-6">

      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          Inventory Management
        </h1>

        <p className="mt-2 text-slate-600">
          Monitor physical stock, reservations and product
          availability.
        </p>
      </div>

      {/* Inventory statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          label="Physical stock"
          value={summary.totalOnHand.toLocaleString()}
          description="Known stock of all products"
        />

        <StatCard
          label="Reserved units"
          value={summary.totalReserved.toLocaleString()}
          description="Stock allocated to orders"
          tone="warning"
        />

        <StatCard
          label="Available units"
          value={summary.totalAvailable.toLocaleString()}
          description="On hand minus reserved"
          tone="success"
        />

        <StatCard
          label="Products requiring attention"
          value={
            summary.lowStockProducts +
            summary.outOfStockProducts +
            summary.unknownProducts
          }
          description="Low, unavailable or unknown stock"
          tone="danger"
        />

      </div>

      {/* Stock information */}
      <div className="grid gap-3 sm:grid-cols-3">

        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <p className="text-sm font-semibold">
            ! Low stock
          </p>
          <p className="mt-1 text-2xl font-bold">
            {summary.lowStockProducts}
          </p>
        </div>

        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-950">
          <p className="text-sm font-semibold">
            × Out of stock
          </p>
          <p className="mt-1 text-2xl font-bold">
            {summary.outOfStockProducts}
          </p>
        </div>

        <div className="rounded-lg border border-slate-300 bg-slate-100 p-4 text-slate-800">
          <p className="text-sm font-semibold">
            ? Unknown stock status
          </p>
          <p className="mt-1 text-2xl font-bold">
            {summary.unknownProducts}
          </p>
        </div>

      </div>

      {summary.unknownProducts > 0 && (
        <p
          role="alert"
          className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950"
        >
          Some inventory records are missing or invalid.
          Stock totals exclude invalid quantities and may
          be incomplete.
        </p>
      )}

      {/* Inventory table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="text-lg font-semibold">
          Stock levels
        </h2>

        <p className="mt-1 text-sm text-slate-600">
          Both active and inactive products are included
          in inventory totals.
        </p>

        {/* Search and filters */}
        <div className="mt-5 grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div>
            <label
              htmlFor="inventory-search"
              className="text-sm font-medium"
            >
              Search products
            </label>

            <input
              id="inventory-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by product name"
              className={inputStyle}
            />
          </div>

          <div>
            <label
              htmlFor="stock-status-filter"
              className="text-sm font-medium"
            >
              Stock status
            </label>

            <select
              id="stock-status-filter"
              value={stockStatus}
              onChange={(event) =>
                setStockStatus(event.target.value)
              }
              className={inputStyle}
            >
              <option value="all">All stock levels</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">
                Out of stock
              </option>
              <option value="unknown">Unknown</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="inventory-product-status"
              className="text-sm font-medium"
            >
              Product status
            </label>

            <select
              id="inventory-product-status"
              value={productStatus}
              onChange={(event) =>
                setProductStatus(event.target.value)
              }
              className={inputStyle}
            >
              <option value="all">All products</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Clear filters
          </button>

        </div>

        {filteredProducts.length === 0 ? (
          <p
            role="status"
            className="mt-6 rounded-lg bg-slate-50 p-6 text-center text-slate-600"
          >
            No inventory records match your filters.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">

            <table className="w-full min-w-[850px] text-left text-sm">

              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">

                <tr>
                  <th scope="col" className="p-3">
                    Product
                  </th>

                  <th scope="col" className="p-3">
                    Product status
                  </th>

                  <th scope="col" className="p-3">
                    On hand
                  </th>

                  <th scope="col" className="p-3">
                    Reserved
                  </th>

                  <th scope="col" className="p-3">
                    Available
                  </th>

                  <th scope="col" className="p-3">
                    Reorder level
                  </th>

                  <th scope="col" className="p-3">
                    Stock status
                  </th>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-200">

                {filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-slate-50"
                  >

                    <th
                      scope="row"
                      className="p-3 font-semibold"
                    >
                      {product.product_name}
                    </th>

                    <td className="p-3">
                      <StatusBadge status={product.status} />
                    </td>

                    <td className="p-3 tabular-nums">
                      {formatQuantity(
                        product.inventory?.quantity_on_hand
                      )}
                    </td>

                    <td className="p-3 tabular-nums">
                      {formatQuantity(
                        product.inventory?.quantity_reserved
                      )}
                    </td>

                    <td className="p-3 font-semibold tabular-nums">
                      {formatQuantity(
                        getAvailableStock(product)
                      )}
                    </td>

                    <td className="p-3 tabular-nums">
                      {product.inventory?.reorder_level === 0
                        ? 'Not set'
                        : formatQuantity(
                            product.inventory?.reorder_level
                          )}
                    </td>

                    <td className="p-3">
                      <StatusBadge
                        status={getStockStatus(product)}
                      />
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

      {/* Business rule explanation */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-blue-950">

        <h2 className="font-semibold">
          Understanding stock availability
        </h2>

        <p className="mt-2 text-sm">
          Available stock = Physical stock − Reserved stock.
        </p>

        <p className="mt-2 text-sm">
          A product is considered low in stock when its
          available quantity is at or below its configured
          reorder level. A reorder level of zero is treated
          as not configured.
        </p>

        <p className="mt-2 text-sm">
          Inactive products retain their physical stock
          but are excluded from the active product catalogue.
        </p>

      </section>

    </section>
  );
}
