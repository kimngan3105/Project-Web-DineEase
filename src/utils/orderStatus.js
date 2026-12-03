export const STATUS_LABEL = {
  PENDING: 'Pending confirmation',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready to serve',
  SERVED: 'Served',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
};

export const STATUS_STYLE = {
  PENDING: 'bg-brand-100 text-brand-700',
  CONFIRMED: 'bg-sky-100 text-sky-800',
  PREPARING: 'bg-orange-100 text-orange-800',
  READY: 'bg-emerald-100 text-emerald-800',
  SERVED: 'bg-teal-100 text-teal-800',
  PAID: 'bg-brand-500 text-on-brand',
  CANCELLED: 'bg-stone-200 text-stone-600',
};

// Order of the steps shown in the order progress bar
export const PROGRESS_STEPS = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'PAID'];
export const FINAL_STATUSES = ['PAID', 'CANCELLED'];

export const ORDER_TYPE_LABEL = {
  DINE_IN: 'Dine in',
  TAKEAWAY: 'Takeaway',
};
export const PAYMENT_METHOD_LABEL = {
  CASH: 'Cash',
  CARD: 'Card',
  TRANSFER: 'Bank transfer',
};

export const formatVND = (n) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n ?? 0);

export const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-US', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '';
