import StatCard from '../../store-finance-shared/components/StatCard';
import StatusBadge from '../../store-finance-shared/components/StatusBadge';

import {
  getAvailableStock,
  getProductSummary,
  getStockStatus,
} from '../services/productService';

export default function StoreDashboard({
  products,
  onNavigate,
}) {
  const summary = getProductSummary(products);

  return (
    <section className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          Store Manager Dashboard
        </h1>

        <p className="mt-2 text-slate-600">
          Monitor products, stock availability and warehouse operations.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          label="Total products"
          value={summary.totalProducts}
          description="Registered products"
        />

        <StatCard
          label="Active products"
          value={summary.activeProducts}
          description="Active catalogue items"
          tone="success"
        />

        <StatCard
          label="Available units"
          value={summary.availableUnits.toLocaleString()}
          description="Known available stock of active products"
          tone="info"
        />

        <StatCard
          label="Out of stock"
          value={summary.outOfStock}
          description="Active products with no available units"
          tone="warning"
        />

      </div>

      {/* Quick actions */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">
          Quick actions
        </h2>

        <div className="mt-4 flex flex-wrap gap-3">

          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="rounded-lg bg-green-800 px-5 py-3 text-sm font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Manage products
          </button>

          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="rounded-lg border border-green-800 px-5 py-3 text-sm font-semibold text-green-900 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            View inventory
          </button>

        </div>
      </section>

      {/* Inventory attention */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              Inventory attention
            </h2>

            <p className="mt-1 text-sm text-slate-600">
              Active products that require stock monitoring.
            </p>
          </div>

          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">
            {summary.attentionProducts.length} items
          </span>
        </div>

        {summary.attentionProducts.length === 0 ? (
          <p className="mt-5 rounded-lg bg-green-50 p-4 text-sm text-green-900">
            No active products currently require stock attention.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th scope="col" className="p-3">
                    Product
                  </th>
                  <th scope="col" className="p-3">
                    Available
                  </th>
                  <th scope="col" className="p-3">
                    Reorder level
                  </th>
                  <th scope="col" className="p-3">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {summary.attentionProducts.map((product) => (
                  <tr key={product.id}>
                    <th
                      scope="row"
                      className="p-3 font-medium"
                    >
                      {product.product_name}
                    </th>

                    <td className="p-3 tabular-nums">
                      {getAvailableStock(product) ?? 'Unknown'}
                    </td>

                    <td className="p-3 tabular-nums">
                      {product.inventory?.reorder_level ?? 'Unknown'}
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

      </section>

    </section>
  );
}
