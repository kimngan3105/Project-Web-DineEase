import { useState } from 'react';
import { PageTitle } from '../components/SectionTitle.jsx';
import { Link } from 'react-router-dom';
import { myOrders } from '../api/endpoints.js';
import EmptyState, { ErrorState } from '../components/EmptyState.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { FINAL_STATUSES, ORDER_TYPE_LABEL, formatTime, formatVND } from '../utils/orderStatus.js';

/** The customer's order list, split into two groups: in progress and history (paid, cancelled). */
export default function MyOrdersPage() {
  const [tab, setTab] = useState('active');
  const { data, loading, error, reload } = useAsync(() => myOrders({ size: 50 }), []);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (loading && !data) return <PageSpinner label="Loading orders..." />;

  const all = data.content;
  const list = all.filter((o) =>
    tab === 'active' ? !FINAL_STATUSES.includes(o.status) : FINAL_STATUSES.includes(o.status),
  );

  const tabClass = (active) =>
    `min-h-11 btn-shape px-4 text-sm font-semibold ${active ? 'bg-brand-500 text-on-brand' : 'bg-white text-stone-700 border border-stone-300 hover:bg-stone-50'}`;

  return (
    <div>
      {/* Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Track Your Orders">My Orders</PageTitle>
      <div className="mt-5 flex gap-2" role="group" aria-label="Filter orders">
        <button
          type="button"
          aria-pressed={tab === 'active'}
          className={tabClass(tab === 'active')}
          onClick={() => setTab('active')}
        >
          In progress ({all.filter((o) => !FINAL_STATUSES.includes(o.status)).length})
        </button>
        <button
          type="button"
          aria-pressed={tab === 'history'}
          className={tabClass(tab === 'history')}
          onClick={() => setTab('history')}
        >
          History ({all.filter((o) => FINAL_STATUSES.includes(o.status)).length})
        </button>
      </div>

      <div className="mt-6">
        {list.length === 0 ? (
          <EmptyState
            title={tab === 'active' ? 'You have no orders in progress' : 'No orders in your history yet'}
            hint={
              tab === 'active'
                ? 'Choose dishes from the menu and place your first order.'
                : 'Paid or cancelled orders will appear here.'
            }
            action={
              <Link
                to="/menu"
                className="flex min-h-11 items-center btn-shape bg-brand-500 px-4 text-sm font-semibold text-on-brand hover:bg-brand-600"
              >
                View menu
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {list.map((o) => (
              <li key={o.id}>
                <Link
                  to={`/orders/${o.id}`}
                  className="block rounded-2xl border border-stone-200 bg-white p-4 hover:border-brand-500"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{o.orderCode}</p>
                      <p className="text-sm text-stone-500">
                        {formatTime(o.createdAt)} · {ORDER_TYPE_LABEL[o.orderType]}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-2 line-clamp-1 text-sm text-stone-600">
                    {o.items.map((i) => `${i.quantity} × ${i.itemName}`).join(', ')}
                  </p>
                  <p className="mt-2 font-semibold text-brand-700">{formatVND(o.total)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
