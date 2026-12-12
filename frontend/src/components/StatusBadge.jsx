import { STATUS_SHORT, STATUS_STYLE } from '../utils/orderStatus.js';

export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status] || 'border-night-600 text-cream-400'} ${className}`}
    >
      {STATUS_SHORT[status] || status}
    </span>
  );
}
