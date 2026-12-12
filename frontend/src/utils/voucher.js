import { formatVND } from './orderStatus.js';

export function voucherBadge(v) {
  return v.type === 'PERCENT' ? `${v.value}% off` : `${formatVND(v.value)} off`;
}

export function voucherConditions(v) {
  const list = [];
  if (v.minSubtotal > 0) list.push(`From ${formatVND(v.minSubtotal)}`);
  if (v.orderType === 'TAKEAWAY') list.push('Takeaway only');
  if (v.orderType === 'DINE_IN') list.push('Dine in only');
  if (v.firstOrderOnly) list.push('First order only');
  if (v.type === 'PERCENT' && v.maxDiscount) list.push(`Up to ${formatVND(v.maxDiscount)}`);
  return list.length ? list : ['Any order'];
}

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
