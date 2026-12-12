import { ArrowLeft, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { cancelOrder, getOrder } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { ErrorState } from '../components/EmptyState.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useOrderStream } from '../hooks/useOrderStream.js';
import {
  FINAL_STATUSES,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PROGRESS_STEPS,
  STATUS_LABEL,
  formatTime,
  formatVND,
} from '../utils/orderStatus.js';

function Progress({ status }) {
  const current = PROGRESS_STEPS.indexOf(status);
  return (
    <ol className="grid gap-0 sm:grid-cols-6" aria-label="Order progress">
      {PROGRESS_STEPS.map((step, index) => {
        const done = index < current;
        const now = index === current;
        return (
          <li
            key={step}
            className="flex items-center gap-3 py-2 sm:flex-col sm:items-start sm:gap-2"
            aria-current={now ? 'step' : undefined}
          >
            <div className="flex items-center gap-2 sm:w-full">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs ${done ? 'border-gold-400 bg-gold-400 text-night-950' : now ? 'border-gold-300 text-gold-200' : 'border-night-600 text-cream-500'}`}
              >
                {done ? <Check size={14} aria-hidden="true" /> : index + 1}
              </span>
              {index < PROGRESS_STEPS.length - 1 && (
                <span
                  className={`hidden h-px flex-1 sm:block ${done ? 'bg-gold-500' : 'bg-night-700'}`}
                  aria-hidden="true"
                />
              )}
            </div>
            <span className={`text-sm ${now ? 'text-gold-200' : done ? 'text-cream-200' : 'text-cream-500'}`}>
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
  const order = useAsync(() => getOrder(id), [id]);
  const [asking, setAsking] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const status = order.data?.status;
  const open = Boolean(status) && !FINAL_STATUSES.includes(status);
  const live = useOrderStream((event) => {
    if (!event || String(event.id) === String(id)) order.reload();
  }, open);
  useEffect(() => {
    if (!open) return undefined;
    const timer = setInterval(order.reload, live ? 60000 : 15000);
    return () => clearInterval(timer);
  }, [open, live]);

  if (order.loading && !order.data) return <PageSpinner />;
  if (order.error && !order.data) return <ErrorState message={order.error.message} onRetry={order.reload} />;
  const o = order.data;

  async function confirmCancel() {
    setCancelling(true);
    try {
      await cancelOrder(o.id, 'Cancelled by customer');
      toast.success('Order cancelled');
      setAsking(false);
      order.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div>
      <Link to="/my-orders" className="inline-flex items-center gap-2 text-sm text-cream-400 hover:text-gold-200">
        <ArrowLeft size={16} aria-hidden="true" /> My orders
      </Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-caps text-5xl">{o.orderCode}</h1>
          <p className="mt-2 text-cream-400">
            {formatTime(o.createdAt)} · {ORDER_TYPE_LABEL[o.orderType]}
            {o.tableCode ? ` · Table ${o.tableCode}` : ''}
          </p>
        </div>
        <StatusBadge status={o.status} className="text-sm" />
      </header>

      <section aria-label="Progress" className="mt-8 border-y border-night-800 py-6">
        {o.status === 'CANCELLED' ? (
          <p className="text-danger-300">
            This order was cancelled{o.cancelReason ? `: ${o.cancelReason.toLowerCase()}` : ''}.
          </p>
        ) : (
          <Progress status={o.status} />
        )}
      </section>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="dishes-title">
          <h2 id="dishes-title" className="display-caps text-3xl">
            Dishes
          </h2>
          <ul className="mt-3 divide-y divide-night-800">
            {o.items.map((i) => (
              <li key={i.menuItemId} className="flex items-baseline py-3">
                <span className="w-10 text-cream-400 tabular-nums">{i.quantity}×</span>
                <span className="text-cream-50">{i.name}</span>
                <span className="leader" aria-hidden="true" />
                <span className="text-cream-50 tabular-nums">{formatVND(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          {o.note && (
            <p className="mt-4 text-sm text-cream-400">
              Note: <span className="text-cream-200">{o.note}</span>
            </p>
          )}
        </section>
        <aside className="frame h-fit bg-wine-900/70 p-6">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-cream-400">Dishes</dt>
              <dd className="tabular-nums">{formatVND(o.subtotal)}</dd>
            </div>
            {o.discount > 0 && (
              <div className="flex justify-between text-gold-200">
                <dt>{o.voucherCode}</dt>
                <dd className="tabular-nums">−{formatVND(o.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-cream-400">VAT</dt>
              <dd className="tabular-nums">{formatVND(o.vat)}</dd>
            </div>
            <div className="flex justify-between border-t border-wine-700 pt-3 text-base">
              <dt className="text-cream-50">Total</dt>
              <dd className="font-semibold text-gold-300 tabular-nums">{formatVND(o.total)}</dd>
            </div>
            <div className="flex justify-between pt-2">
              <dt className="text-cream-400">Payment</dt>
              <dd>{PAYMENT_METHOD_LABEL[o.paymentMethod]}</dd>
            </div>
          </dl>
          {o.status === 'PENDING' && (
            <Button variant="danger" className="mt-6 w-full" onClick={() => setAsking(true)}>
              Cancel order
            </Button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={asking}
        title="Cancel this order?"
        message="The restaurant has not confirmed it yet, so nothing has been cooked. This cannot be undone."
        confirmText="Cancel order"
        cancelText="Keep it"
        danger
        loading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setAsking(false)}
      />
    </div>
  );
}
