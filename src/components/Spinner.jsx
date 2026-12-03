/** "Loading" spinner. size: 'sm' (inside a button) or 'md'. */
export default function Spinner({ size = 'md', label = 'Loading' }) {
  const dimension = size === 'sm' ? 'h-4 w-4 border-2' : 'h-8 w-8 border-[3px]';
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block animate-spin rounded-full border-current border-t-transparent ${dimension}`}
    />
  );
}

/** Loading area for the whole content region. */
export function PageSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-brand-700">
      <Spinner />
      <p className="text-sm text-stone-600">{label}</p>
    </div>
  );
}
