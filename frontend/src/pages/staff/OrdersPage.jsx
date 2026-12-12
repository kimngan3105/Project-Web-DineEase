import { useState } from 'react';
import { staff } from '../../api/endpoints.js';
import DataTable from '../../components/DataTable.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import {
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  STATUS_SHORT,
  formatTime,
  formatVND,
} from '../../utils/orderStatus.js';
import { DateFilter, FilterBar, SearchFilter, SelectFilter, toOptions } from './Filters.jsx';
import OrderPanel from './OrderPanel.jsx';

export default function OrdersPage() {
  const list = usePagedList(staff.orders, { sort: 'createdAt,desc' });
  const [selected, setSelected] = useState(null);
  const f = list.filters;

  const columns = [
    {
      key: 'orderCode',
      label: 'Order',
      sortKey: 'orderCode',
      render: (o) => <span className="font-medium text-cream-50">{o.orderCode}</span>,
    },
    { key: 'createdAt', label: 'Placed', sortKey: 'createdAt', render: (o) => formatTime(o.createdAt) },
    { key: 'customerName', label: 'Guest', sortKey: 'customerName' },
    {
      key: 'orderType',
      label: 'Type',
      render: (o) => (o.tableCode ? `Table ${o.tableCode}` : ORDER_TYPE_LABEL[o.orderType]),
    },
    { key: 'status', label: 'Status', sortKey: 'status', render: (o) => <StatusBadge status={o.status} /> },
    { key: 'total', label: 'Total', sortKey: 'total', align: 'right', render: (o) => formatVND(o.total) },
  ];

  return (
    <div>
      <PageHeader
        title="Orders"
        intro="Search by order code, guest or table. Click a row to see the dishes and act on it."
      />
      <FilterBar onReset={list.resetFilters}>
        <SearchFilter value={f.q} onChange={(v) => list.setFilter('q', v)} placeholder="DE-20261210, Ha, A05" />
        <SelectFilter
          label="Status"
          value={f.status}
          onChange={(v) => list.setFilter('status', v)}
          options={toOptions(STATUS_SHORT)}
        />
        <SelectFilter
          label="Type"
          value={f.orderType}
          onChange={(v) => list.setFilter('orderType', v)}
          options={toOptions(ORDER_TYPE_LABEL)}
        />
        <SelectFilter
          label="Payment"
          value={f.paymentMethod}
          onChange={(v) => list.setFilter('paymentMethod', v)}
          options={toOptions(PAYMENT_METHOD_LABEL)}
        />
        <DateFilter label="From" value={f.from} onChange={(v) => list.setFilter('from', v)} />
        <DateFilter label="To" value={f.to} onChange={(v) => list.setFilter('to', v)} />
      </FilterBar>
      {list.error && !list.data ? (
        <ErrorState message={list.error.message} onRetry={list.reload} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={list.rows}
            sort={list.sort}
            onSort={list.setSort}
            onRowClick={setSelected}
            empty={list.loading ? 'Loading' : 'No orders match these filters.'}
          />
          {list.pageInfo && <Pagination {...list.pageInfo} onPage={list.setPage} onSize={list.setSize} />}
        </>
      )}
      <OrderPanel
        order={selected}
        onClose={() => setSelected(null)}
        onChanged={() => {
          setSelected(null);
          list.reload();
        }}
      />
    </div>
  );
}
