export default function StatCard({
  label,
  value,
  description,
  tone = 'default',
}) {
  const tones = {
    default: 'border-slate-300 text-slate-900',
    success: 'border-green-700 text-green-900',
    warning: 'border-amber-600 text-amber-900',
    danger: 'border-red-700 text-red-900',
    info: 'border-blue-700 text-blue-900',
  };

  return (
    <article
      className={`rounded-xl border border-l-4 bg-white p-5 shadow-sm ${
        tones[tone] || tones.default
      }`}
    >
      <p className="text-sm font-medium text-slate-600">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold tabular-nums">
        {value}
      </p>

      {description && (
        <p className="mt-2 text-sm text-slate-600">
          {description}
        </p>
      )}
    </article>
  );
}
