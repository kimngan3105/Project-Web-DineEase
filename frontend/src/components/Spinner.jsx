export default function Spinner({ size = 'md', label = 'Loading' }) {
  const dimension = size === 'sm' ? 'h-4 w-4 border-2' : 'h-7 w-7 border-2';
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block animate-spin rounded-full border-current border-t-transparent ${dimension}`}
    />
  );
}

export function PageSpinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-gold-300">
      <Spinner />
      <p className="text-sm text-cream-400">{label}</p>
    </div>
  );
}
