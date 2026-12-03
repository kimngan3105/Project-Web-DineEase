import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { VARIANTS } from './Button.jsx';

/**A link with button shape (same style as Button). Use it when clicking navigates to another page. */
export default function LinkButton({ to, variant = 'primary', arrow = false, className = '', children, ...props }) {
  return (
    <Link
      to={to}
      className={`btn-shape inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
      {arrow && <Icon name="arrowUpRight" circle className="h-6 w-6" />}
    </Link>
  );
}
