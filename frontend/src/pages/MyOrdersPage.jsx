import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { myOrders } from '../api/endpoints.js';
import { LinkButton } from '../components/Button.jsx';
import EmptyState, { ErrorState } from '../components/EmptyState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { ORDER_TYPE_LABEL, formatTime, formatVND } from '../utils/orderStatus.js';

const TABS = [
  { key: 'active', label: 'In progress' },
  { key: 'history', label: 'Past orders' },
];

export default function MyOrdersPage() {
  const [scope, setScope] = useState('active');
  const orders = useAsync(() => myOrders({ scope }), [scope]);

  return (
    <div>
      <PageHeader title="My orders" />
      <div role="tablist" aria-label="Order list" className="mb-2 flex gap-6 border-b border-night-700">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={scope === t.key}
            onClick={() => setScope(t.key)}
            className={`-mb-px cursor-pointer border-b-2 pb-3 text-sm ${scope === t.key ? 'border-gold-400 text-gold-200' : 'border-transparent text-cream-400 hover:text-cream-50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {orders.loading && !orders.data ? (
        <PageSpinner />
      ) : orders.error ? (
        <ErrorState message={orders.error.message} onRetry={orders.reload} />
      ) : orders.data.length === 0 ? (
        <EmptyState
          title={scope === 'active' ? 'Nothing cooking right now' : 'No past orders yet'}
          hint={
            scope === 'active'
              ? 'Orders you place show up here until they are paid.'
              : 'Finished and cancelled orders are kept here.'
          }
          action={<LinkButton to="/menu">Order something</LinkButton>}
        />
      ) : (
        <ul className="divide-y divide-night-800">
          {orders.data.map((o) => (
            <li key={o.id}>
              <Link
                to={`/orders/${o.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 py-5 hover:bg-night-900"
              >
                <div className="min-w-48 flex-1">
                  <p className="font-semibold tracking-wide text-cream-50">{o.orderCode}</p>
                  <p className="text-sm text-cream-400">
                    {formatTime(o.createdAt)} · {ORDER_TYPE_LABEL[o.orderType]}
                    {o.tableCode ? ` · Table ${o.tableCode}` : ''} · {o.items.reduce((s, i) => s + i.quantity, 0)}{' '}
                    dishes
                  </p>
                </div>
                <StatusBadge status={o.status} />
                <p className="w-32 text-right text-cream-50 tabular-nums">{formatVND(o.total)}</p>
                <ChevronRight size={18} className="text-cream-500" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
