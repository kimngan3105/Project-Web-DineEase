import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Link } from 'react-router-dom';
import { staff } from '../../api/endpoints.js';
import { ErrorState } from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { PageSpinner } from '../../components/Spinner.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { STATUS_SHORT, formatVND } from '../../utils/orderStatus.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Tooltip);

const GOLD = '#d3af5c';
const GRID = 'rgba(221, 208, 189, 0.08)';
const TICK = '#9a8b78';

const axis = {
  grid: { color: GRID },
  ticks: { color: TICK, font: { family: 'Be Vietnam Pro' } },
  border: { display: false },
};
const tooltip = {
  backgroundColor: '#1a0f0c',
  borderColor: '#4a352d',
  borderWidth: 1,
  titleColor: '#f6eee2',
  bodyColor: '#ddd0bd',
  padding: 10,
};

function Figure({ label, value, note, to }) {
  const body = (
    <>
      <p className="text-sm text-cream-400">{label}</p>
      <p className="mt-2 text-3xl text-cream-50 tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-cream-500">{note}</p>}
    </>
  );
  return to ? (
    <Link to={to} className="block border-l border-night-700 pl-5 hover:border-gold-500">
      {body}
    </Link>
  ) : (
    <div className="border-l border-night-700 pl-5">{body}</div>
  );
}

export default function DashboardPage() {
  const [days, setDays] = useState(7);
  const summary = useAsync(() => staff.dashboard({ days }), [days]);

  if (summary.loading && !summary.data) return <PageSpinner />;
  if (summary.error && !summary.data) return <ErrorState message={summary.error.message} onRetry={summary.reload} />;
  const s = summary.data;
  const labels = s.revenueByDay.map((d) =>
    new Date(d.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
  );

  return (
    <div>
      <PageHeader
        title="Overview"
        intro="Paid orders only. Figures refresh when you open the page."
        actions={
          <div role="group" aria-label="Period" className="flex rounded border border-night-600">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={`min-h-9 cursor-pointer px-3 text-sm ${days === d ? 'bg-wine-800 text-gold-200' : 'text-cream-400 hover:text-cream-50'}`}
              >
                {d} days
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Figure label="Revenue today" value={formatVND(s.revenueToday)} note={`${s.ordersToday} orders placed today`} />
        <Figure
          label={`Revenue, last ${days} days`}
          value={formatVND(s.revenueRange)}
          note={`Average order ${formatVND(s.averageOrderValue)}`}
        />
        <Figure label="Open orders" value={s.activeOrders} note="Not yet paid or cancelled" to="/staff/orders" />
        <Figure
          label="Low stock"
          value={s.lowStockCount}
          note={s.lowStockCount ? 'Ingredients under their reorder level' : 'Everything above its reorder level'}
          to="/staff/stock"
        />
      </div>

      <div className="mt-10 grid gap-8 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="rev-title" className="rounded border border-night-700 bg-night-900 p-5">
          <h2
            id="rev-title"
            className="text-sm font-medium text-cream-50 [font-family:var(--font-sans)] [font-stretch:100%]"
          >
            Revenue per day
          </h2>
          <div className="mt-4 h-72">
            <Line
              data={{
                labels,
                datasets: [
                  {
                    data: s.revenueByDay.map((d) => d.revenue),
                    borderColor: GOLD,
                    backgroundColor: 'rgba(211, 175, 92, 0.12)',
                    fill: true,
                    tension: 0.3,
                    pointRadius: 3,
                    pointBackgroundColor: GOLD,
                  },
                ],
              }}
              options={{
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                  tooltip: { ...tooltip, callbacks: { label: (c) => formatVND(c.parsed.y) } },
                },
                scales: { x: axis, y: { ...axis, ticks: { ...axis.ticks, callback: (v) => `${v / 1000}k` } } },
              }}
            />
          </div>
        </section>
        <section aria-labelledby="top-title" className="rounded border border-night-700 bg-night-900 p-5">
          <h2
            id="top-title"
            className="text-sm font-medium text-cream-50 [font-family:var(--font-sans)] [font-stretch:100%]"
          >
            Best sellers, portions
          </h2>
          <div className="mt-4 h-72">
            <Bar
              data={{
                labels: s.topItems.map((t) => t.name),
                datasets: [
                  {
                    data: s.topItems.map((t) => t.quantity),
                    backgroundColor: '#7d1d2e',
                    hoverBackgroundColor: GOLD,
                    borderRadius: 2,
                  },
                ],
              }}
              options={{
                indexAxis: 'y',
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip },
                scales: {
                  x: axis,
                  y: { ...axis, grid: { display: false }, ticks: { ...axis.ticks, color: '#ddd0bd' } },
                },
              }}
            />
          </div>
        </section>
      </div>

      <section aria-labelledby="status-title" className="mt-8">
        <h2
          id="status-title"
          className="text-sm font-medium text-cream-50 [font-family:var(--font-sans)] [font-stretch:100%]"
        >
          Today by status
        </h2>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
          {Object.entries(s.ordersByStatus).map(([status, count]) => (
            <div key={status} className="flex items-baseline gap-2">
              <dt className="text-sm text-cream-400">{STATUS_SHORT[status]}</dt>
              <dd className="text-lg text-cream-50 tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
