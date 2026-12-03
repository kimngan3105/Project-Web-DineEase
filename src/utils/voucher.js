import { formatVND } from './orderStatus.js';

//Voucher display helpers (used on the home page and the checkout page). They only format text, they do NOT decide whether a code is valid.

/** Short label in the round badge: "-10%" or "-20K". */
export function voucherBadge(v) {
  return v.type === 'PERCENT' ? `-${v.value}%` : `-${Math.round(v.value / 1000)}K`;
}

/** The conditions of use, one short line per condition. */
export function voucherConditions(v) {
  const list = [];
  if (v.minSubtotal > 0) list.push(`Orders from ${formatVND(v.minSubtotal)}`);
  if (v.orderType === 'TAKEAWAY') list.push('Takeaway orders only');
  if (v.orderType === 'DINE_IN') list.push('Dine-in only');
  if (v.firstOrderOnly) list.push('First order only');
  if (v.type === 'PERCENT' && v.maxDiscount) list.push(`Maximum discount ${formatVND(v.maxDiscount)}`);
  return list.length ? list : ['Applies to all orders'];
}

export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US') : '');
