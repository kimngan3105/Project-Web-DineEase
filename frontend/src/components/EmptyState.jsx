export default function EmptyState({ title, hint, action, className = '' }) {
  return (
    <div className={`mx-auto max-w-md px-6 py-14 text-center ${className}`}>
      <p className="text-lg font-medium text-cream-50">{title}</p>
      {hint && <p className="mt-1.5 text-cream-400">{hint}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="mx-auto max-w-md px-6 py-12 text-center">
      <p className="text-lg font-medium text-danger-300">Could not load this</p>
      <p className="mt-1.5 text-cream-400">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 min-h-11 cursor-pointer rounded border border-gold-500/60 px-4 text-sm font-semibold text-gold-200 hover:bg-night-800"
        >
          Try again
        </button>
      )}
    </div>
  );
}
