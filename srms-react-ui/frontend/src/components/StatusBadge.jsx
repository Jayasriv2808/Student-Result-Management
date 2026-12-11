export default function StatusBadge({ status }) {
  const isPass = status === 'PASS';
  const colorClasses = isPass
    ? 'bg-[var(--success)]/15 text-[var(--success)]'
    : 'bg-[var(--error)]/15 text-[var(--error)]';

  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${colorClasses}`}>
      {status}
    </span>
  );
}
