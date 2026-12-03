import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { cancelOrder, getOrder } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { ErrorState } from '../components/EmptyState.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  FINAL_STATUSES,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PROGRESS_STEPS,
  STATUS_LABEL,
  formatTime,
  formatVND,
} from '../utils/orderStatus.js';

/** Progress bar: completed steps are colored, the current step is emphasized. */
function ProgressSteps({ status }) {
  const current = PROGRESS_STEPS.indexOf(status);
  return (
    <ol className="flex flex-col gap-3 md:flex-row md:gap-0" aria-label="Order progress">
      {PROGRESS_STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className="flex items-center gap-3 md:flex-1 md:flex-col md:text-center"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${done ? 'bg-brand-500 text-on-brand' : 'bg-stone-200 text-stone-500'} ${index === current ? 'ring-4 ring-brand-100' : ''}`}
            >
              {done ? '✓' : index + 1}
            </span>
            <span className={`text-sm ${done ? 'font-medium text-stone-900' : 'text-stone-500'}`}>
              {STATUS_LABEL[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrder(await getOrder(id));
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Automatically refresh the status every 5 seconds until the order is finished (paid or cancelled)
  useEffect(() => {
    if (!order || FINAL_STATUSES.includes(order.status)) return undefined;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [order, load]);

  async function handleCancel() {
    setCancelling(true);
    try {
      setOrder(await cancelOrder(id));
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(err.message); // for example: the order was already confirmed by the restaurant so it cannot be cancelled
      load();
    } finally {
      setCancelling(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <PageSpinner label="Loading order..." />;
  if (error && !order) return <ErrorState message={error.message} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/my-orders" className="text-sm font-medium text-brand-700 hover:underline">
          ← Back to my orders
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-ink-900">{order.orderCode}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-stone-600">Placed at {formatTime(order.createdAt)}</p>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        {order.status === 'CANCELLED' ? (
          <p role="status" className="rounded-lg bg-stone-100 px-4 py-3 text-stone-700">
            This order has been cancelled.
          </p>
        ) : (
          <ProgressSteps status={order.status} />
        )}
        {order.status === 'PENDING' && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
            <p className="text-sm text-stone-600">You can cancel the order until the restaurant confirms it.</p>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Cancel order
            </Button>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <h2 className="border-b border-stone-200 p-4 text-lg font-semibold">Ordered dishes</h2>
          <ul className="divide-y divide-stone-200">
            {order.items.map((i) => (
              <li key={i.menuItemId} className="flex justify-between gap-4 p-4">
                <div>
                  <p className="font-medium">{i.itemName}</p>
                  <p className="text-sm text-stone-500">
                    {formatVND(i.unitPrice)} × {i.quantity}
                  </p>
                </div>
                <p className="font-semibold tabular-nums">{formatVND(i.lineTotal)}</p>
              </li>
            ))}
          </ul>
        </section>

        <aside className="h-fit space-y-4 rounded-2xl border border-stone-200 bg-white p-5 text-sm">
          <dl className="space-y-2">
            <div className="flex justify-between">
              <dt className="text-stone-600">Order type</dt>
              <dd>{ORDER_TYPE_LABEL[order.orderType]}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Payment</dt>
              <dd>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</dd>
            </div>
            {/* [NEW] Promo code used for this order (the discount amount is shown in the totals block below) */}
            {order.voucherCode && (
              <div className="flex justify-between">
                <dt className="text-stone-600">Promo code</dt>
                <dd className="font-semibold">{order.voucherCode}</dd>
              </div>
            )}
            {order.note && (
              <div>
                <dt className="text-stone-600">Note</dt>
                <dd className="mt-1">{order.note}</dd>
              </div>
            )}
          </dl>
          <dl className="space-y-2 border-t border-stone-200 pt-4">
            <div className="flex justify-between">
              <dt className="text-stone-600">Items</dt>
              <dd className="tabular-nums">{formatVND(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-stone-600">Discount</dt>
                <dd className="tabular-nums">−{formatVND(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-stone-600">VAT</dt>
              <dd className="tabular-nums">{formatVND(order.vatAmount)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums text-brand-700">{formatVND(order.total)}</dd>
            </div>
          </dl>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        danger
        loading={cancelling}
        title="Cancel this order?"
        message="Once cancelled, the order cannot be restored. Are you sure you want to cancel it?"
        confirmText="Cancel order"
        onConfirm={handleCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
