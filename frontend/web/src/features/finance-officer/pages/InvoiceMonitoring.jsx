import { useState } from 'react';

import InvoiceTable from '../components/InvoiceTable';
import InvoiceDetails from '../components/InvoiceDetails';

import {
  filterInvoices,
  formatMoney,
} from '../services/financeService';

const inputStyle =
  'mt-2 w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800';

export default function InvoiceMonitoring({
  invoices,
  initialFilter = 'all',
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(initialFilter);
  const [selectedId, setSelectedId] = useState(null);

  const selectedInvoice = invoices.find(
    (invoice) => invoice.id === selectedId
  );

  const filteredInvoices = filterInvoices(invoices, {
    search,
    filter,
  });

  const filteredBalance = filteredInvoices.reduce(
    (total, invoice) =>
      total + invoice.outstandingCents,
    0
  );

  return (
    <section className="space-y-6">

      <div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Invoice Monitoring
        </h1>

        <p className="mt-2 text-slate-600">
          View invoices, outstanding balances and
          overdue customer payments.
        </p>

      </div>

      {selectedInvoice ? (
        <InvoiceDetails
          invoice={selectedInvoice}
          onBack={() => setSelectedId(null)}
        />
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-3">

            <div>

              <label
                htmlFor="invoice-search"
                className="text-sm font-medium"
              >
                Search invoices
              </label>

              <input
                id="invoice-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Invoice number or customer"
                className={inputStyle}
              />

            </div>

            <div>

              <label
                htmlFor="invoice-filter"
                className="text-sm font-medium"
              >
                Invoice status
              </label>

              <select
                id="invoice-filter"
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value)
                }
                className={inputStyle}
              >

                <option value="all">
                  All invoices
                </option>

                <option value="outstanding">
                  Outstanding invoices
                </option>

                <option value="overdue">
                  Overdue invoices
                </option>

                <option value="unpaid">
                  Unpaid
                </option>

                <option value="partially_paid">
                  Partially paid
                </option>

                <option value="paid">
                  Paid
                </option>

                <option value="cancelled">
                  Cancelled
                </option>

              </select>

            </div>

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
              className="rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
            >
              Clear filters
            </button>

          </div>

          <div className="my-5 rounded-lg border border-green-200 bg-green-50 p-4">

            <p className="text-sm text-green-950">
              Outstanding balance of displayed invoices
            </p>

            <p className="mt-1 text-xl font-bold text-green-950">
              {formatMoney(filteredBalance)}
            </p>

          </div>

          <InvoiceTable
            invoices={filteredInvoices}
            onView={(invoice) =>
              setSelectedId(invoice.id)
            }
          />

          <p
            aria-live="polite"
            className="mt-4 text-sm text-slate-600"
          >
            Showing {filteredInvoices.length} of{' '}
            {invoices.length} invoices
          </p>

        </section>
      )}

    </section>
  );
}
