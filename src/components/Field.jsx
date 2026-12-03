/** An input field with a label, hint and error message. Set htmlFor equal to the input's id so screen readers understand it. */
export default function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink-900">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger-700">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-ink-500">{hint}</p>
      )}
    </div>
  );
}

/**
 * Pill-shaped input (fully rounded) with a light yellow border, like the fields of the Hotika template.*/
// eslint-disable-next-line react-refresh/only-export-components
export const inputClass = (error) =>
  `w-full min-h-12 rounded-full border bg-white px-5 py-2 text-base text-ink-900 placeholder:text-ink-500/70 ${
    error ? 'border-danger-600' : 'border-brand-200'
  } focus:border-brand-500`;
