// [UI REDESIGN] This file only changes COLOR CLASS NAMES (pine -> brand/ink, chili -> danger, saffron -> brand) and BUTTON SHAPE (rounded-lg -> btn-shape).
// Logic is unchanged.
/** Empty state: always says why it is empty and suggests what to do next (action is a button or a link). */
export default function EmptyState({ title, hint, action }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {hint && <p className="mt-1 text-stone-600">{hint}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

/** Error state: says clearly what happened and offers a way to retry. */
export function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-md rounded-2xl border border-danger-600/30 bg-white px-6 py-10 text-center"
    >
      <p className="text-lg font-semibold text-danger-700">
        Could not load data
      </p>
      <p className="mt-1 text-stone-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 min-h-11 btn-shape bg-brand-500 px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-600"
        >
          Try again
        </button>
      )}
    </div>
  );
}
