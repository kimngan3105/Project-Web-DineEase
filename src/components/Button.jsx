import Icon from './Icon.jsx';
import Spinner from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-brand-500 text-on-brand hover:bg-brand-600',
  accent: 'bg-accent-500 text-white hover:bg-accent-600',
  secondary: 'border border-brand-500 bg-white text-ink-900 hover:bg-brand-50',
  danger: 'bg-danger-600 text-white hover:bg-danger-700',
  ghost: 'text-ink-900 hover:bg-brand-50',
};

/**
 * Shared button. loading=true: shows a spinner and disables the button (prevents multiple clicks).
 * min-h-11 (44px) makes it easy to tap on a phone.
 */
export default function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  arrow = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`btn-shape inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
      {arrow && !loading && <Icon name="arrowUpRight" circle className="h-6 w-6" />}
    </button>
  );
}

export { VARIANTS };
