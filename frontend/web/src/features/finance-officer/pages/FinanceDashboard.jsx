import StatCard from '../../store-finance-shared/components/StatCard';

import InvoiceTable from '../components/InvoiceTable';

import {
  getFinanceSummary,
  formatMoney,
} from '../services/financeService';

export default function FinanceDashboard({
  invoices,
  onNavigate,
}) {
  const summary = getFinanceSummary(invoices);

  return (
    <section className="space-y-6">

      <div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Finance Dashboard
        </h1>

        <p className="mt-2 text-slate-600">
          Monitor outstanding invoices and customer
          payment obligations.
        </p>

      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          label="Outstanding balance"
          value={formatMoney(summary.outstandingCents)}
          description="Unsettled invoice balances"
        />

        <StatCard
          label="Overdue balance"
          value={formatMoney(summary.overdueCents)}
          description="Outstanding beyond due date"
          tone="danger"
        />

        <StatCard
          label="Outstanding invoices"
          value={summary.outstandingCount}
          tone="warning"
        />

        <StatCard
          label="Overdue invoices"
          value={summary.overdueCount}
          tone="danger"
        />

      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">

        <p className="text-sm font-semibold text-blue-950">
          Allocated payments awaiting verification
        </p>

        <p className="mt-2 text-2xl font-bold text-blue-950">
          {formatMoney(summary.pendingCents)}
        </p>

        <p className="mt-2 text-sm text-blue-900">
          Pending payments are not deducted from
          confirmed outstanding balances.
        </p>

      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="text-lg font-semibold">
          Quick actions
        </h2>

        <div className="mt-4 flex flex-wrap gap-3">

          <button
            type="button"
            onClick={() =>
              onNavigate('invoices', 'outstanding')
            }
            className="rounded-lg bg-green-800 px-4 py-3 text-sm font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            View outstanding invoices
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigate('invoices', 'overdue')
            }
            className="rounded-lg border border-red-700 px-4 py-3 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Monitor overdue payments
          </button>

        </div>

      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-lg font-semibold">
              Overdue invoices
            </h2>

            <p className="mt-1 text-sm text-slate-600">
              Earliest due dates are displayed first.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigate('invoices', 'overdue')
            }
            className="rounded-md border border-green-700 px-3 py-2 text-sm font-medium text-green-900 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            View all
          </button>

        </div>

        <div className="mt-5">

          <InvoiceTable
            invoices={summary.overdueInvoices.slice(0, 5)}
          />

        </div>

      </section>

    </section>
  );
}
