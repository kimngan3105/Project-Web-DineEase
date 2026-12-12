import { Link } from 'react-router-dom';
import Spinner from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-gold-400 text-night-950 hover:bg-gold-300',
  secondary: 'border border-gold-500/60 text-gold-200 hover:border-gold-300 hover:bg-night-800',
  wine: 'bg-wine-700 text-gold-100 hover:bg-wine-600',
  ghost: 'text-cream-200 hover:bg-night-800 hover:text-gold-200',
  danger: 'border border-danger-500/70 text-danger-300 hover:bg-danger-700/30',
  quiet: 'text-danger-300 hover:bg-danger-700/20',
};

const SIZES = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-5 text-sm',
  lg: 'min-h-12 px-6 text-base',
};

export function buttonClass(variant = 'primary', size = 'md', className = '') {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

export default function Button({
  variant,
  size,
  loading = false,
  disabled = false,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  return (
    <button type={type} disabled={disabled || loading} className={buttonClass(variant, size, className)} {...props}>
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}

export function LinkButton({ to, variant, size, className = '', children, ...props }) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
