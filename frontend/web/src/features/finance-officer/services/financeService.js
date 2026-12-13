function localDate(offset = 0) {
  const date = new Date();

  date.setDate(date.getDate() + offset);

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

const shops = [
  { id: 1, shop_name: 'City Super Mart' },
  { id: 2, shop_name: 'Green Grocery' },
  { id: 3, shop_name: 'Sunrise Stores' },
  { id: 4, shop_name: 'Fresh Choice' },
  { id: 5, shop_name: 'Central Mini Mart' },
];

const invoices = [
  {
    id: 1,
    invoice_number: 'INV-0001',
    order_id: 101,
    issue_date: localDate(-30),
    due_date: localDate(-10),
    total_amount: '25000.00',
    status: 'partially_paid',
  },
  {
    id: 2,
    invoice_number: 'INV-0002',
    order_id: 102,
    issue_date: localDate(-25),
    due_date: localDate(-5),
    total_amount: '18000.00',
    status: 'unpaid',
  },
  {
    id: 3,
    invoice_number: 'INV-0003',
    order_id: 103,
    issue_date: localDate(-10),
    due_date: localDate(10),
    total_amount: '32000.00',
    status: 'partially_paid',
  },
  {
    id: 4,
    invoice_number: 'INV-0004',
    order_id: 104,
    issue_date: localDate(-20),
    due_date: localDate(0),
    total_amount: '15000.00',
    status: 'unpaid',
  },
  {
    id: 5,
    invoice_number: 'INV-0005',
    order_id: 105,
    issue_date: localDate(-35),
    due_date: localDate(-15),
    total_amount: '12000.00',
    status: 'paid',
  },
  {
    id: 6,
    invoice_number: 'INV-0006',
    order_id: 106,
    issue_date: localDate(-5),
    due_date: localDate(15),
    total_amount: '8000.00',
    status: 'cancelled',
  },
  {
    id: 7,
    invoice_number: 'INV-0007',
    order_id: 107,
    issue_date: localDate(-5),
    due_date: localDate(15),
    total_amount: '10000.00',
    status: 'unpaid',
  },
];

// Demonstration order-to-shop relationships.
const orders = [
  { id: 101, shop_id: 1 },
  { id: 102, shop_id: 2 },
  { id: 103, shop_id: 3 },
  { id: 104, shop_id: 4 },
  { id: 105, shop_id: 5 },
  { id: 106, shop_id: 2 },
  { id: 107, shop_id: 1 },
];

const payments = [
  {
    id: 1,
    shop_id: 1,
    amount: '10000.00',
    payment_method: 'cash',
    status: 'verified',
  },
  {
    id: 2,
    shop_id: 2,
    amount: '5000.00',
    payment_method: 'bank_transfer',
    status: 'pending',
  },
  {
    id: 3,
    shop_id: 3,
    amount: '12000.00',
    payment_method: 'bank_transfer',
    status: 'verified',
  },
  {
    id: 4,
    shop_id: 5,
    amount: '12000.00',
    payment_method: 'cash',
    status: 'verified',
  },
  {
    id: 5,
    shop_id: 1,
    amount: '3000.00',
    payment_method: 'cheque',
    status: 'rejected',
  },
];

const paymentAllocations = [
  {
    id: 1,
    payment_id: 1,
    invoice_id: 1,
    allocated_amount: '10000.00',
  },
  {
    id: 2,
    payment_id: 2,
    invoice_id: 2,
    allocated_amount: '5000.00',
  },
  {
    id: 3,
    payment_id: 3,
    invoice_id: 3,
    allocated_amount: '12000.00',
  },
  {
    id: 4,
    payment_id: 4,
    invoice_id: 5,
    allocated_amount: '12000.00',
  },
  {
    id: 5,
    payment_id: 5,
    invoice_id: 1,
    allocated_amount: '3000.00',
  },
];

export function toCents(amount) {
  const value = String(amount).trim();

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) {
    throw new Error('Invalid monetary amount.');
  }

  const [whole, decimal = ''] = value.split('.');

  return (
    Number(whole) * 100 +
    Number(decimal.padEnd(2, '0'))
  );
}

const currency = new Intl.NumberFormat('en-LK', {
  style: 'currency',
  currency: 'LKR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(cents) {
  return currency.format(cents / 100);
}

export function calculateInvoice(
  invoice,
  allocations,
  paymentRecords,
  today = localDate()
) {
  const totalCents = toCents(invoice.total_amount);

  let verifiedPaidCents = 0;
  let pendingCents = 0;

  const invoiceAllocations = allocations.filter(
    (allocation) =>
      allocation.invoice_id === invoice.id
  );

  for (const allocation of invoiceAllocations) {
    const payment = paymentRecords.find(
      (record) =>
        record.id === allocation.payment_id
    );

    if (!payment) {
      throw new Error('Missing payment record.');
    }

    const allocatedCents = toCents(
      allocation.allocated_amount
    );

    if (payment.status === 'verified') {
      verifiedPaidCents += allocatedCents;
    }

    if (payment.status === 'pending') {
      pendingCents += allocatedCents;
    }
  }

  if (verifiedPaidCents > totalCents) {
    throw new Error(
      'Verified allocations exceed invoice total.'
    );
  }

  const isCancelled =
    invoice.status === 'cancelled';

  const outstandingCents = isCancelled
    ? 0
    : totalCents - verifiedPaidCents;

  const isOverdue =
    !isCancelled &&
    outstandingCents > 0 &&
    invoice.due_date < today;

  let calculatedStatus;

  if (isCancelled) {
    calculatedStatus = 'cancelled';
  } else if (outstandingCents === 0) {
    calculatedStatus = 'paid';
  } else if (verifiedPaidCents > 0) {
    calculatedStatus = 'partially_paid';
  } else {
    calculatedStatus = 'unpaid';
  }

  return {
    ...invoice,
    totalCents,
    verifiedPaidCents,
    pendingCents,
    outstandingCents,
    isOverdue,
    calculatedStatus,
    statusMismatch:
      calculatedStatus !== invoice.status,
  };
}

export async function getInvoices() {
  const records = invoices.map((invoice) => {
    const order = orders.find(
      (record) => record.id === invoice.order_id
    );

    const shop = shops.find(
      (record) => record.id === order?.shop_id
    );

    if (!shop) {
      throw new Error('Missing invoice customer.');
    }

    return {
      ...calculateInvoice(
        invoice,
        paymentAllocations,
        payments
      ),

      shop_id: shop.id,
      shop_name: shop.shop_name,
    };
  });

  return structuredClone(records);
}

export function getFinanceSummary(records) {
  const outstanding = records.filter(
    (invoice) =>
      invoice.outstandingCents > 0 &&
      invoice.status !== 'cancelled'
  );

  const overdue = outstanding.filter(
    (invoice) => invoice.isOverdue
  );

  return {
    outstandingCount: outstanding.length,

    outstandingCents: outstanding.reduce(
      (total, invoice) =>
        total + invoice.outstandingCents,
      0
    ),

    overdueCount: overdue.length,

    overdueCents: overdue.reduce(
      (total, invoice) =>
        total + invoice.outstandingCents,
      0
    ),

    pendingCents: records
      .filter(
        (invoice) =>
          invoice.status !== 'cancelled'
      )
      .reduce(
        (total, invoice) =>
          total + invoice.pendingCents,
        0
      ),

    overdueInvoices: [...overdue].sort(
      (a, b) =>
        a.due_date.localeCompare(b.due_date)
    ),
  };
}

export function filterInvoices(
  records,
  { search = '', filter = 'all' } = {}
) {
  const query = search.trim().toLowerCase();

  return records
    .filter((invoice) => {
      const matchesSearch =
        invoice.invoice_number
          .toLowerCase()
          .includes(query) ||
        invoice.shop_name
          .toLowerCase()
          .includes(query);

      let matchesFilter = true;

      if (filter === 'outstanding') {
        matchesFilter =
          invoice.outstandingCents > 0;
      } else if (filter === 'overdue') {
        matchesFilter = invoice.isOverdue;
      } else if (filter !== 'all') {
        matchesFilter =
          invoice.calculatedStatus === filter;
      }

      return matchesSearch && matchesFilter;
    })
    .sort(
      (a, b) =>
        a.due_date.localeCompare(b.due_date) ||
        a.id - b.id
    );
}
