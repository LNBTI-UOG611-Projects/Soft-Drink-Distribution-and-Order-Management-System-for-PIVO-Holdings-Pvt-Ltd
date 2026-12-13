import StatusBadge from '../../store-finance-shared/components/StatusBadge';

import { formatMoney } from '../services/financeService';

export default function InvoiceTable({
  invoices,
  onView,
}) {
  if (invoices.length === 0) {
    return (
      <p
        role="status"
        className="rounded-lg bg-slate-50 p-6 text-center text-slate-600"
      >
        No matching invoices found.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">

      <table className="w-full min-w-[900px] text-left text-sm">

        <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">

          <tr>
            <th scope="col" className="p-3">
              Invoice
            </th>

            <th scope="col" className="p-3">
              Customer
            </th>

            <th scope="col" className="p-3">
              Due date
            </th>

            <th scope="col" className="p-3">
              Total amount
            </th>

            <th scope="col" className="p-3">
              Outstanding
            </th>

            <th scope="col" className="p-3">
              Status
            </th>

            {onView && (
              <th scope="col" className="p-3">
                Action
              </th>
            )}
          </tr>

        </thead>

        <tbody className="divide-y divide-slate-200">

          {invoices.map((invoice) => (
            <tr
              key={invoice.id}
              className="hover:bg-slate-50"
            >

              <th scope="row" className="p-3 font-semibold">
                {invoice.invoice_number}
              </th>

              <td className="p-3">
                {invoice.shop_name}
              </td>

              <td className="p-3 whitespace-nowrap">
                {invoice.due_date}
              </td>

              <td className="p-3 whitespace-nowrap tabular-nums">
                {formatMoney(invoice.totalCents)}
              </td>

              <td
                className={`p-3 whitespace-nowrap font-semibold tabular-nums ${
                  invoice.isOverdue
                    ? 'text-red-800'
                    : 'text-slate-900'
                }`}
              >
                {formatMoney(invoice.outstandingCents)}
              </td>

              <td className="p-3">

                <div className="flex flex-wrap gap-1.5">

                  <StatusBadge
                    status={invoice.calculatedStatus}
                  />

                  {invoice.isOverdue && (
                    <StatusBadge status="overdue" />
                  )}

                </div>

                {invoice.statusMismatch && (
                  <p className="mt-2 text-xs text-red-800">
                    Status requires reconciliation
                  </p>
                )}

              </td>

              {onView && (
                <td className="p-3">

                  <button
                    type="button"
                    onClick={() => onView(invoice)}
                    aria-label={`View invoice ${invoice.invoice_number}`}
                    className="rounded-md border border-green-700 px-3 py-2 font-medium text-green-900 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                  >
                    View
                  </button>

                </td>
              )}

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  );
}
