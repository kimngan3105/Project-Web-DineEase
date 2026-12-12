import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { PageSpinner } from '../../components/Spinner.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useOrderStream } from '../../hooks/useOrderStream.js';
import LiveStatus from '../../components/LiveStatus.jsx';
import {
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  formatClock,
  formatVND,
  minutesSince,
} from '../../utils/orderStatus.js';
import { fromServer } from '../../utils/validators.js';
import OrderPanel, { OrderLines } from './OrderPanel.jsx';

const GROUPS = [
  { status: 'PENDING', title: 'To confirm', hint: 'New orders from guests. Confirm to send them to the kitchen.' },
  { status: 'READY', title: 'To serve', hint: 'The kitchen finished these. Mark served once they reach the table.' },
  { status: 'SERVED', title: 'To pay', hint: 'Guests who are done eating.' },
];

function PaymentDialog({ order, onClose, onPaid }) {
  const toast = useToast();
  const [method, setMethod] = useState(order.paymentMethod);
  const [received, setReceived] = useState(String(order.total));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const cash = Number(received) || 0;
  const change = cash - order.total;

  async function submit(event) {
    event.preventDefault();
    if (method === 'CASH' && change < 0) {
      setErrors({ receivedAmount: 'This is less than the total' });
      return;
    }
    setSaving(true);
    try {
      const paid = await staff.recordPayment(order.id, {
        method,
        receivedAmount: method === 'CASH' ? cash : order.total,
      });
      toast.success(`${paid.orderCode} paid`);
      onPaid();
    } catch (err) {
      setErrors(fromServer(err.fieldErrors));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={`Payment · ${order.tableCode ? `Table ${order.tableCode}` : 'Takeaway'}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Not now
          </Button>
          <Button type="submit" form="pay-form" loading={saving}>
            Record payment
          </Button>
        </>
      }
    >
      <OrderLines order={order} />
      <p className="mt-3 flex justify-between border-t border-night-700 pt-3 text-lg">
        <span className="text-cream-50">Total</span>
        <span className="font-semibold text-gold-300 tabular-nums">{formatVND(order.total)}</span>
      </p>
      <form id="pay-form" onSubmit={submit} noValidate className="mt-5 space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-cream-50">Paid with</legend>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => (
              <label
                key={value}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded border text-sm ${method === value ? 'border-gold-400 bg-wine-900 text-gold-200' : 'border-night-600 text-cream-200'}`}
              >
                <input
                  type="radio"
                  name="method"
                  value={value}
                  checked={method === value}
                  onChange={() => setMethod(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {method === 'CASH' && (
          <Field
            label="Cash received"
            htmlFor="receivedAmount"
            error={errors.receivedAmount}
            hint={change >= 0 ? `Change to give back: ${formatVND(change)}` : undefined}
          >
            <input
              id="receivedAmount"
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              className="field tabular-nums"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
              aria-invalid={Boolean(errors.receivedAmount)}
            />
          </Field>
        )}
      </form>
    </Modal>
  );
}

export default function CashierPage() {
  const toast = useToast();
  const orders = useAsync(() => staff.orders({ status: 'PENDING,READY,SERVED', size: 100, sort: 'createdAt,asc' }), []);
  const [selected, setSelected] = useState(null);
  const [paying, setPaying] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [fresh, setFresh] = useState(0);
  const live = useOrderStream((event) => {
    if (event?.change === 'CREATED') setFresh((n) => n + 1);
    orders.reload();
  });

  useEffect(() => {
    const timer = setInterval(orders.reload, live ? 30000 : 15000);
    return () => clearInterval(timer);
  }, [live]);

  async function quick(order, status) {
    setBusyId(order.id);
    try {
      await staff.setOrderStatus(order.id, status);
      orders.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (orders.loading && !orders.data) return <PageSpinner />;
  if (orders.error && !orders.data) return <ErrorState message={orders.error.message} onRetry={orders.reload} />;
  const list = orders.data.content;

  return (
    <div>
      <PageHeader
        title="Cashier"
        actions={
          <>
            <LiveStatus live={live} />
            {fresh > 0 && (
              <Button variant="primary" size="sm" onClick={() => setFresh(0)} aria-live="polite">
                {fresh} new {fresh === 1 ? 'order' : 'orders'}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={orders.reload}>
              <RefreshCw size={15} aria-hidden="true" /> Refresh
            </Button>
          </>
        }
      />
      <div className="space-y-12">
        {GROUPS.map((g) => {
          const rows = list.filter((o) => o.status === g.status);
          return (
            <section key={g.status} aria-labelledby={`g-${g.status}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-night-700 pb-2">
                <h2 id={`g-${g.status}`} className="display-caps text-3xl">
                  {g.title} <span className="text-lg text-cream-400 [font-family:var(--font-sans)]">{rows.length}</span>
                </h2>
                <p className="text-sm text-cream-500">{g.hint}</p>
              </div>
              {rows.length === 0 ? (
                <p className="py-6 text-sm text-cream-500">Nothing here.</p>
              ) : (
                <ul className="divide-y divide-night-800">
                  {rows.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
                      <button
                        type="button"
                        onClick={() => setSelected(o)}
                        className="min-w-52 flex-1 cursor-pointer text-left"
                      >
                        <p className="font-semibold text-cream-50">
                          {o.tableCode ? `Table ${o.tableCode}` : 'Takeaway'}{' '}
                          <span className="font-normal text-cream-500">· {o.orderCode}</span>
                        </p>
                        <p className="text-sm text-cream-400">
                          {o.customerName} · {o.items.reduce((s, i) => s + i.quantity, 0)} dishes ·{' '}
                          {formatClock(o.createdAt)}, {minutesSince(o.createdAt)} min ago ·{' '}
                          {ORDER_TYPE_LABEL[o.orderType]}
                        </p>
                      </button>
                      <p className="w-32 text-right text-cream-50 tabular-nums">{formatVND(o.total)}</p>
                      {g.status === 'PENDING' && (
                        <Button size="sm" loading={busyId === o.id} onClick={() => quick(o, 'CONFIRMED')}>
                          Confirm
                        </Button>
                      )}
                      {g.status === 'READY' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyId === o.id}
                          onClick={() => quick(o, 'SERVED')}
                        >
                          Mark served
                        </Button>
                      )}
                      {g.status === 'SERVED' && (
                        <Button size="sm" onClick={() => setPaying(o)}>
                          Take payment
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      <OrderPanel
        order={selected}
        onClose={() => setSelected(null)}
        onChanged={() => {
          setSelected(null);
          orders.reload();
        }}
      />
      {paying && (
        <PaymentDialog
          order={paying}
          onClose={() => setPaying(null)}
          onPaid={() => {
            setPaying(null);
            orders.reload();
          }}
        />
      )}
    </div>
  );
}
