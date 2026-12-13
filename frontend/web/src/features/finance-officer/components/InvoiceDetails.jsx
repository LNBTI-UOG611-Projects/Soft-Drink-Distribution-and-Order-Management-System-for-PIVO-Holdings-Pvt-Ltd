import StatusBadge from '../../store-finance-shared/components/StatusBadge';

import { formatMoney } from '../services/financeService';

export default function InvoiceDetails({
  invoice,
  onBack,
}) {
  const details = [
    ['Invoice number', invoice.invoice_number],
    ['Customer', invoice.shop_name],
    ['Order ID', invoice.order_id],
    ['Issue date', invoice.issue_date],
    ['Due date', invoice.due_date],
    ['Invoice total', formatMoney(invoice.totalCents)],
    [
      'Verified payments',
      formatMoney(invoice.verifiedPaidCents),
    ],
    [
      'Pending allocated payments',
      formatMoney(invoice.pendingCents),
    ],
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

      <button
        type="button"
        onClick={onBack}
        className="rounded-md border border-slate-400 px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
      >
        ← Back to invoices
      </button>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

        <h2 className="text-xl font-bold">
          Invoice {invoice.invoice_number}
        </h2>

        <div className="flex flex-wrap gap-2">

          <StatusBadge
            status={invoice.calculatedStatus}
          />

          {invoice.isOverdue && (
            <StatusBadge status="overdue" />
          )}

        </div>

      </div>

      <dl className="mt-6 grid gap-5 sm:grid-cols-2">

        {details.map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg bg-slate-50 p-4"
          >

            <dt className="text-sm text-slate-600">
              {label}
            </dt>

            <dd className="mt-1 break-words font-semibold text-slate-900">
              {value}
            </dd>

          </div>
        ))}

      </dl>

      <div className="mt-6 rounded-lg border border-green-300 bg-green-50 p-5">

        <p className="text-sm font-semibold text-green-950">
          Outstanding balance
        </p>

        <p className="mt-2 text-2xl font-bold text-green-950">
          {formatMoney(invoice.outstandingCents)}
        </p>

      </div>

      {invoice.status === 'cancelled' && (
        <p className="mt-4 rounded-lg bg-slate-100 p-4 text-sm text-slate-800">
          This invoice is cancelled and is excluded
          from outstanding balance calculations.
        </p>
      )}

      {invoice.statusMismatch && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-900"
        >
          The stored invoice status differs from the
          calculated payment status. Reconciliation
          is required.
        </p>
      )}

    </section>
  );
}
