export default function Field({ label, htmlFor, error, hint, children, className = '' }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-cream-50">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger-300">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-cream-500">{hint}</p>
      )}
    </div>
  );
}

export const fieldProps = (id, error) => ({
  id,
  'aria-invalid': Boolean(error),
  'aria-describedby': error ? `${id}-error` : undefined,
  className: 'field',
});
