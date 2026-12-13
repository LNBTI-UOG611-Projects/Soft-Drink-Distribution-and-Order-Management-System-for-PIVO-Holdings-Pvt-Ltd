const styles = {
  success:
    'border-green-300 bg-green-50 text-green-900',

  warning:
    'border-amber-300 bg-amber-50 text-amber-950',

  danger:
    'border-red-300 bg-red-50 text-red-900',

  neutral:
    'border-slate-300 bg-slate-100 text-slate-800',

  info:
    'border-blue-300 bg-blue-50 text-blue-900',
};

const statuses = {
  active: {
    label: 'Active',
    symbol: '✓',
    tone: 'success',
  },

  inactive: {
    label: 'Inactive',
    symbol: 'Ⅱ',
    tone: 'neutral',
  },

  in_stock: {
    label: 'In stock',
    symbol: '✓',
    tone: 'success',
  },

  low_stock: {
    label: 'Low stock',
    symbol: '!',
    tone: 'warning',
  },

  out_of_stock: {
    label: 'Out of stock',
    symbol: '×',
    tone: 'danger',
  },

  paid: {
    label: 'Paid',
    symbol: '✓',
    tone: 'success',
  },

  unpaid: {
    label: 'Unpaid',
    symbol: '!',
    tone: 'warning',
  },

  partially_paid: {
    label: 'Partially paid',
    symbol: '◐',
    tone: 'info',
  },

  partial: {
    label: 'Partially paid',
    symbol: '◐',
    tone: 'info',
  },

  pending: {
    label: 'Pending',
    symbol: '…',
    tone: 'warning',
  },

  overdue: {
    label: 'Overdue',
    symbol: '!',
    tone: 'danger',
  },

  cancelled: {
    label: 'Cancelled',
    symbol: '×',
    tone: 'neutral',
  },

  verified: {
    label: 'Verified',
    symbol: '✓',
    tone: 'success',
  },

  rejected: {
    label: 'Rejected',
    symbol: '×',
    tone: 'danger',
  },
};

export default function StatusBadge({ status }) {
  const item = statuses[status] ?? {
    label: 'Unknown',
    symbol: '?',
    tone: 'neutral',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[item.tone]}`}
    >
      <span aria-hidden="true">
        {item.symbol}
      </span>

      {item.label}
    </span>
  );
}
