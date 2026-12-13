const statusStyles = {
  active: {
    label: 'Active',
    symbol: '✓',
    style: 'bg-green-100 text-green-900',
  },
  inactive: {
    label: 'Inactive',
    symbol: 'Ⅱ',
    style: 'bg-slate-200 text-slate-800',
  },
  in_stock: {
    label: 'In stock',
    symbol: '✓',
    style: 'bg-green-100 text-green-900',
  },
  low_stock: {
    label: 'Low stock',
    symbol: '!',
    style: 'bg-amber-100 text-amber-900',
  },
  out_of_stock: {
    label: 'Out of stock',
    symbol: '×',
    style: 'bg-red-100 text-red-900',
  },
  paid: {
    label: 'Paid',
    symbol: '✓',
    style: 'bg-green-100 text-green-900',
  },
  pending: {
    label: 'Pending',
    symbol: '…',
    style: 'bg-blue-100 text-blue-900',
  },
  partial: {
    label: 'Partially paid',
    symbol: '◐',
    style: 'bg-amber-100 text-amber-900',
  },
  overdue: {
    label: 'Overdue',
    symbol: '!',
    style: 'bg-red-100 text-red-900',
  },
};

export default function StatusBadge({ status }) {
  const config = statusStyles[status] || {
    label: 'Unknown',
    symbol: '?',
    style: 'bg-slate-100 text-slate-800',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${config.style}`}
    >
      <span aria-hidden="true">{config.symbol}</span>
      {config.label}
    </span>
  );
}
