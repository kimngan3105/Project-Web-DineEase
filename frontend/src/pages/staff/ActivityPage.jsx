import { staff } from '../../api/endpoints.js';
import DataTable from '../../components/DataTable.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { formatTime } from '../../utils/orderStatus.js';
import { DateFilter, FilterBar, SearchFilter, SelectFilter } from './Filters.jsx';

const ENTITIES = ['USER', 'ORDER', 'MENU_ITEM', 'CATEGORY', 'INGREDIENT', 'TABLE', 'VOUCHER', 'SHIFT'];
const ACTIONS = [
  'LOGIN',
  'CREATE_USER',
  'UPDATE_USER',
  'DISABLE_USER',
  'UNLOCK_USER',
  'UPDATE_ORDER_STATUS',
  'RECORD_PAYMENT',
  'CREATE_MENU_ITEM',
  'UPDATE_MENU_ITEM',
  'DELETE_MENU_ITEM',
  'RESTOCK_INGREDIENT',
  'CREATE_SHIFT',
  'UPDATE_SHIFT',
  'DELETE_SHIFT',
];
const pretty = (text) => text.charAt(0) + text.slice(1).toLowerCase().replaceAll('_', ' ');

export default function ActivityPage() {
  const list = usePagedList(staff.auditLogs, { sort: 'createdAt,desc', size: 20 });
  const f = list.filters;

  const columns = [
    {
      key: 'createdAt',
      label: 'When',
      sortKey: 'createdAt',
      render: (l) => <span className="tabular-nums">{formatTime(l.createdAt)}</span>,
    },
    {
      key: 'userName',
      label: 'Who',
      sortKey: 'userName',
      render: (l) => <span className="text-cream-50">{l.userName}</span>,
    },
    { key: 'action', label: 'Did', render: (l) => pretty(l.action) },
    { key: 'entity', label: 'On', render: (l) => `${pretty(l.entityType)} #${l.entityId}` },
    {
      key: 'details',
      label: 'Details',
      className: 'text-cream-400',
      render: (l) =>
        l.details
          ? Object.entries(l.details)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ')
          : '',
    },
    { key: 'ipAddress', label: 'IP', className: 'text-cream-500 tabular-nums' },
  ];

  return (
    <div>
      <PageHeader title="Activity log" intro="Every change staff make is recorded here and cannot be edited." />
      <FilterBar onReset={list.resetFilters}>
        <SearchFilter value={f.q} onChange={(v) => list.setFilter('q', v)} label="Person" placeholder="Staff name" />
        <SelectFilter
          label="Action"
          value={f.action}
          onChange={(v) => list.setFilter('action', v)}
          options={ACTIONS.map((a) => ({ value: a, label: pretty(a) }))}
        />
        <SelectFilter
          label="Record"
          value={f.entityType}
          onChange={(v) => list.setFilter('entityType', v)}
          options={ENTITIES.map((e) => ({ value: e, label: pretty(e) }))}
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
            empty={list.loading ? 'Loading' : 'No activity matches.'}
          />
          {list.pageInfo && <Pagination {...list.pageInfo} onPage={list.setPage} onSize={list.setSize} />}
        </>
      )}
    </div>
  );
}
