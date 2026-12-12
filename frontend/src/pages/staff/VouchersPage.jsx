import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import DataTable from '../../components/DataTable.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import { useToast } from '../../components/Toast.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { ORDER_TYPE_LABEL } from '../../utils/orderStatus.js';
import { focusFirstError, fromServer } from '../../utils/validators.js';
import { formatDate, voucherBadge, voucherConditions } from '../../utils/voucher.js';
import { FilterBar, SearchFilter, SelectFilter } from './Filters.jsx';

const STATUS_LABEL = { ACTIVE: 'Running', UPCOMING: 'Scheduled', EXPIRED: 'Ended', DISABLED: 'Turned off' };
const toLocal = (iso) => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }) : '');

function VoucherForm({ voucher, onClose, onSaved }) {
  const toast = useToast();
  const [v, setV] = useState({
    code: voucher?.code || '',
    title: voucher?.title || '',
    description: voucher?.description || '',
    type: voucher?.type || 'PERCENT',
    value: voucher?.value ?? '',
    maxDiscount: voucher?.maxDiscount ?? '',
    minSubtotal: voucher?.minSubtotal ?? 0,
    orderType: voucher?.orderType || '',
    firstOrderOnly: voucher?.firstOrderOnly || false,
    validFrom: toLocal(voucher?.validFrom) || toLocal(new Date().toISOString()),
    validTo: toLocal(voucher?.validTo),
    active: voucher?.active ?? true,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setV({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!/^[A-Z0-9]{4,30}$/.test(v.code.trim().toUpperCase())) found.code = '4 to 30 letters or digits';
    if (!v.title.trim()) found.title = 'Enter a title';
    if (!(Number(v.value) > 0)) found.value = 'Enter a value above 0';
    if (v.type === 'PERCENT' && Number(v.value) > 100) found.value = 'At most 100%';
    if (!v.validTo) found.validTo = 'Choose an end date';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...v,
        code: v.code.trim().toUpperCase(),
        value: Number(v.value),
        maxDiscount: v.type === 'PERCENT' && v.maxDiscount !== '' ? Number(v.maxDiscount) : null,
        minSubtotal: Number(v.minSubtotal || 0),
        orderType: v.orderType || null,
        validFrom: `${v.validFrom}T00:00:00`,
        validTo: `${v.validTo}T23:59:59`,
      };
      if (voucher) await staff.updateVoucher(voucher.id, body);
      else await staff.createVoucher(body);
      toast.success('Promo code saved');
      onSaved();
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
      wide
      title={voucher ? voucher.code : 'New promo code'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="voucher-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="voucher-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" htmlFor="code" error={errors.code}>
          <input
            id="code"
            className="field uppercase"
            value={v.code}
            onChange={set('code')}
            aria-invalid={Boolean(errors.code)}
          />
        </Field>
        <Field label="Title" htmlFor="title" error={errors.title}>
          <input
            id="title"
            className="field"
            value={v.title}
            onChange={set('title')}
            aria-invalid={Boolean(errors.title)}
          />
        </Field>
        <Field label="Discount type" htmlFor="type">
          <select id="type" className="field" value={v.type} onChange={set('type')}>
            <option value="PERCENT">Percent of the order</option>
            <option value="FIXED">Fixed amount</option>
          </select>
        </Field>
        <Field label={v.type === 'PERCENT' ? 'Percent' : 'Amount, VND'} htmlFor="value" error={errors.value}>
          <input
            id="value"
            type="number"
            min={0}
            className="field tabular-nums"
            value={v.value}
            onChange={set('value')}
            aria-invalid={Boolean(errors.value)}
          />
        </Field>
        {v.type === 'PERCENT' && (
          <Field label="Cap, VND (optional)" htmlFor="maxDiscount">
            <input
              id="maxDiscount"
              type="number"
              min={0}
              className="field tabular-nums"
              value={v.maxDiscount}
              onChange={set('maxDiscount')}
            />
          </Field>
        )}
        <Field label="Minimum order, VND" htmlFor="minSubtotal">
          <input
            id="minSubtotal"
            type="number"
            min={0}
            className="field tabular-nums"
            value={v.minSubtotal}
            onChange={set('minSubtotal')}
          />
        </Field>
        <Field label="Order type" htmlFor="orderType">
          <select id="orderType" className="field" value={v.orderType} onChange={set('orderType')}>
            <option value="">Any</option>
            {Object.entries(ORDER_TYPE_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Starts" htmlFor="validFrom">
          <input id="validFrom" type="date" className="field" value={v.validFrom} onChange={set('validFrom')} />
        </Field>
        <Field label="Ends" htmlFor="validTo" error={errors.validTo}>
          <input
            id="validTo"
            type="date"
            className="field"
            value={v.validTo}
            onChange={set('validTo')}
            aria-invalid={Boolean(errors.validTo)}
          />
        </Field>
        <div className="flex flex-col gap-3 sm:col-span-2">
          <label className="flex items-center gap-3 text-sm text-cream-200">
            <input
              type="checkbox"
              checked={v.firstOrderOnly}
              onChange={set('firstOrderOnly')}
              className="h-4 w-4 accent-[var(--color-gold-400)]"
            />{' '}
            First order only
          </label>
          <label className="flex items-center gap-3 text-sm text-cream-200">
            <input
              type="checkbox"
              checked={v.active}
              onChange={set('active')}
              className="h-4 w-4 accent-[var(--color-gold-400)]"
            />{' '}
            Turned on
          </label>
        </div>
      </form>
    </Modal>
  );
}

export default function VouchersPage() {
  const list = usePagedList(staff.vouchers, { sort: 'validTo,desc' });
  const [editing, setEditing] = useState(undefined);
  const f = list.filters;

  const columns = [
    {
      key: 'code',
      label: 'Code',
      sortKey: 'code',
      render: (v) => <span className="font-semibold tracking-wide text-gold-200">{v.code}</span>,
    },
    { key: 'title', label: 'Offer', render: (v) => <span className="text-cream-50">{voucherBadge(v)}</span> },
    {
      key: 'conditions',
      label: 'Conditions',
      className: 'text-cream-400',
      render: (v) => voucherConditions(v).join(' · '),
    },
    {
      key: 'validTo',
      label: 'Runs',
      sortKey: 'validTo',
      render: (v) => `${formatDate(v.validFrom)} – ${formatDate(v.validTo)}`,
    },
    { key: 'used', label: 'Used', sortKey: 'used', align: 'right' },
    {
      key: 'status',
      label: 'Status',
      render: (v) => (
        <span className={v.status === 'ACTIVE' ? 'text-ok-300' : 'text-cream-400'}>{STATUS_LABEL[v.status]}</span>
      ),
    },
    {
      key: 'actions',
      label: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (v) => (
        <button
          type="button"
          onClick={() => setEditing(v)}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-cream-50"
          aria-label={`Edit ${v.code}`}
        >
          <Pencil size={15} aria-hidden="true" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Promo codes"
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} aria-hidden="true" /> New code
          </Button>
        }
      />
      <FilterBar onReset={list.resetFilters}>
        <SearchFilter value={f.q} onChange={(v) => list.setFilter('q', v)} placeholder="Code or title" />
        <SelectFilter
          label="Status"
          value={f.status}
          onChange={(v) => list.setFilter('status', v)}
          options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))}
        />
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
            empty={list.loading ? 'Loading' : 'No promo codes match.'}
          />
          {list.pageInfo && <Pagination {...list.pageInfo} onPage={list.setPage} onSize={list.setSize} />}
        </>
      )}
      {editing !== undefined && (
        <VoucherForm
          voucher={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            list.reload();
          }}
        />
      )}
    </div>
  );
}
