export const STATUS_LABEL = {
  PENDING: 'Waiting for confirmation',
  CONFIRMED: 'Confirmed',
  PREPARING: 'In the kitchen',
  READY: 'Ready to serve',
  SERVED: 'Served',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
};

export const STATUS_SHORT = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready',
  SERVED: 'Served',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
};

export const STATUS_STYLE = {
  PENDING: 'border-warn-300/50 text-warn-300',
  CONFIRMED: 'border-info-300/50 text-info-300',
  PREPARING: 'border-gold-300/60 text-gold-300',
  READY: 'border-ok-300/60 text-ok-300',
  SERVED: 'border-cream-400/50 text-cream-200',
  PAID: 'border-gold-400 bg-gold-400 text-night-950',
  CANCELLED: 'border-night-600 text-cream-500 line-through',
};

export const PROGRESS_STEPS = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'PAID'];
export const FINAL_STATUSES = ['PAID', 'CANCELLED'];
export const ALL_STATUSES = [...PROGRESS_STEPS, 'CANCELLED'];

export const NEXT_STATUS = {
  PENDING: { status: 'CONFIRMED', label: 'Confirm order', roles: ['CASHIER', 'MANAGER'] },
  CONFIRMED: { status: 'PREPARING', label: 'Start cooking', roles: ['COOK', 'MANAGER'] },
  PREPARING: { status: 'READY', label: 'Mark ready', roles: ['COOK', 'MANAGER'] },
  READY: { status: 'SERVED', label: 'Mark served', roles: ['CASHIER', 'MANAGER'] },
};

export const STAFF_CAN_CANCEL = { PENDING: ['CASHIER', 'MANAGER'], CONFIRMED: ['CASHIER', 'MANAGER'] };

export const ORDER_TYPE_LABEL = { DINE_IN: 'Dine in', TAKEAWAY: 'Takeaway' };
export const PAYMENT_METHOD_LABEL = { CASH: 'Cash', CARD: 'Card', TRANSFER: 'Bank transfer' };

const vnd = new Intl.NumberFormat('en-US');
export const formatVND = (n) => `${vnd.format(Math.round(n ?? 0))} VND`;

export const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '';

export const formatClock = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';

export function minutesSince(iso) {
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
}
