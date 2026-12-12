import { Clock, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { PageSpinner } from '../../components/Spinner.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useOrderStream } from '../../hooks/useOrderStream.js';
import LiveStatus from '../../components/LiveStatus.jsx';
import { NEXT_STATUS, formatClock, minutesSince } from '../../utils/orderStatus.js';

const COLUMNS = [
  { status: 'CONFIRMED', title: 'New', empty: 'No new tickets.' },
  { status: 'PREPARING', title: 'Cooking', empty: 'Nothing on the stove.' },
  { status: 'READY', title: 'Ready to serve', empty: 'Nothing waiting at the pass.' },
];

function Ticket({ order, onAdvance, busy }) {
  const { user } = useAuth();
  const next = NEXT_STATUS[order.status];
  const waited = minutesSince(order.confirmedAt || order.createdAt);
  const late = waited >= 20 && order.status !== 'READY';
  return (
    <li className={`rounded border bg-night-900 p-4 ${late ? 'border-danger-500/70' : 'border-night-700'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold tracking-wide text-cream-50">
            {order.tableCode ? `Table ${order.tableCode}` : 'Takeaway'}
          </p>
          <p className="text-xs text-cream-500">{order.orderCode}</p>
        </div>
        <p className={`flex items-center gap-1 text-sm tabular-nums ${late ? 'text-danger-300' : 'text-cream-400'}`}>
          <Clock size={14} aria-hidden="true" /> {waited} min
        </p>
      </div>
      <ul className="mt-3 space-y-1">
        {order.items.map((i) => (
          <li key={i.menuItemId} className="flex gap-3 text-cream-50">
            <span className="w-7 font-semibold text-gold-300 tabular-nums">{i.quantity}</span>
            <span>{i.name}</span>
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-3 border-l-2 border-gold-400 pl-3 text-sm text-gold-200">{order.note}</p>}
      {next && next.roles.includes(user.role) && (
        <Button
          size="sm"
          variant={order.status === 'CONFIRMED' ? 'primary' : 'secondary'}
          className="mt-4 w-full"
          loading={busy}
          onClick={() => onAdvance(order, next.status)}
        >
          {next.label}
        </Button>
      )}
      {order.status === 'READY' && (
        <p className="mt-3 text-xs text-cream-500">
          Ready since {formatClock(order.updatedAt || order.createdAt)}. The cashier marks it served.
        </p>
      )}
    </li>
  );
}

export default function KitchenPage() {
  const toast = useToast();
  const orders = useAsync(() => staff.kitchenOrders(), []);
  const [busyId, setBusyId] = useState(null);
  const [fresh, setFresh] = useState(0);
  const live = useOrderStream((event) => {
    if (event?.status === 'CONFIRMED') setFresh((n) => n + 1);
    orders.reload();
  });

  useEffect(() => {
    const timer = setInterval(orders.reload, live ? 30000 : 10000);
    return () => clearInterval(timer);
  }, [live]);

  useEffect(() => {
    const base = 'Kitchen · DineEase';
    document.title = fresh > 0 ? `(${fresh}) ${base}` : base;
    return () => {
      document.title = 'DineEase';
    };
  }, [fresh]);

  async function advance(order, status) {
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

  return (
    <div>
      <PageHeader
        title="Kitchen"
        intro="Oldest tickets first. Red means waiting 20 minutes or more."
        actions={
          <>
            <LiveStatus live={live} />
            {fresh > 0 && (
              <Button variant="primary" size="sm" onClick={() => setFresh(0)} aria-live="polite">
                {fresh} new {fresh === 1 ? 'ticket' : 'tickets'}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={orders.reload}>
              <RefreshCw size={15} aria-hidden="true" /> Refresh
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = orders.data.filter((o) => o.status === col.status);
          return (
            <section key={col.status} aria-labelledby={`col-${col.status}`}>
              <h2
                id={`col-${col.status}`}
                className="flex items-baseline justify-between border-b border-night-700 pb-2"
              >
                <span className="display-caps text-2xl">{col.title}</span>
                <span className="text-sm text-cream-400 tabular-nums [font-family:var(--font-sans)]">
                  {list.length}
                </span>
              </h2>
              {list.length === 0 ? (
                <p className="py-8 text-center text-sm text-cream-500">{col.empty}</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {list.map((o) => (
                    <Ticket key={o.id} order={o} onAdvance={advance} busy={busyId === o.id} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
