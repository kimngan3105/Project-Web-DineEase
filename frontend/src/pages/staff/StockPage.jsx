import { AlertTriangle, PackagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { focusFirstError, fromServer } from '../../utils/validators.js';
import { FilterBar, SearchFilter, SelectFilter } from './Filters.jsx';

const UNITS = ['G', 'KG', 'ML', 'L', 'PIECE'];
const UNIT_LABEL = { G: 'g', KG: 'kg', ML: 'ml', L: 'l', PIECE: 'pcs' };
const amount = (n, unit) => `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 3 })} ${UNIT_LABEL[unit]}`;

function IngredientForm({ ingredient, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({
    name: ingredient?.name || '',
    unit: ingredient?.unit || 'KG',
    stock: ingredient?.stock ?? 0,
    reorderLevel: ingredient?.reorderLevel ?? 0,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!values.name.trim()) found.name = 'Enter a name';
    if (Number(values.stock) < 0) found.stock = 'Cannot be negative';
    if (Number(values.reorderLevel) < 0) found.reorderLevel = 'Cannot be negative';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    setSaving(true);
    try {
      const body = { ...values, stock: Number(values.stock || 0), reorderLevel: Number(values.reorderLevel || 0) };
      if (ingredient) await staff.updateIngredient(ingredient.id, body);
      else await staff.createIngredient(body);
      toast.success('Ingredient saved');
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
      title={ingredient ? ingredient.name : 'New ingredient'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="ingredient-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="ingredient-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" error={errors.name} className="sm:col-span-2">
          <input
            id="name"
            className="field"
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field label="Unit" htmlFor="unit">
          <select
            id="unit"
            className="field"
            value={values.unit}
            onChange={(e) => setValues({ ...values, unit: e.target.value })}
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABEL[u]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="In stock" htmlFor="stock" error={errors.stock}>
          <input
            id="stock"
            type="number"
            min={0}
            step="0.1"
            className="field tabular-nums"
            value={values.stock}
            onChange={(e) => setValues({ ...values, stock: e.target.value })}
          />
        </Field>
        <Field
          label="Reorder when below"
          htmlFor="reorderLevel"
          error={errors.reorderLevel}
          className="sm:col-span-2"
          hint="You get a low-stock warning under this amount."
        >
          <input
            id="reorderLevel"
            type="number"
            min={0}
            step="0.1"
            className="field !w-40 tabular-nums"
            value={values.reorderLevel}
            onChange={(e) => setValues({ ...values, reorderLevel: e.target.value })}
          />
        </Field>
      </form>
    </Modal>
  );
}

function RestockForm({ ingredient, onClose, onSaved }) {
  const toast = useToast();
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!(Number(quantity) > 0)) {
      setError('Enter an amount above 0');
      return;
    }
    setSaving(true);
    try {
      const updated = await staff.restock(ingredient.id, Number(quantity));
      toast.success(`${updated.name} now at ${amount(updated.stock, updated.unit)}`);
      onSaved();
    } catch (err) {
      setError(err.fieldErrors?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={`Restock ${ingredient.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="restock-form" loading={saving}>
            Add to stock
          </Button>
        </>
      }
    >
      <p className="text-sm text-cream-400">
        Now {amount(ingredient.stock, ingredient.unit)}, reorder level{' '}
        {amount(ingredient.reorderLevel, ingredient.unit)}.
      </p>
      <form id="restock-form" onSubmit={submit} noValidate className="mt-4">
        <Field label={`Amount received, ${UNIT_LABEL[ingredient.unit]}`} htmlFor="quantity" error={error}>
          <input
            id="quantity"
            type="number"
            min={0}
            step="0.1"
            autoFocus
            className="field !w-40 tabular-nums"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-invalid={Boolean(error)}
          />
        </Field>
      </form>
    </Modal>
  );
}

export default function StockPage() {
  const { user } = useAuth();
  const toast = useToast();
  const list = usePagedList(staff.ingredients, { sort: 'name,asc', size: 20 });
  const [editing, setEditing] = useState(undefined);
  const [restocking, setRestocking] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const manager = user.role === 'MANAGER';
  const f = list.filters;

  async function remove() {
    setBusy(true);
    try {
      await staff.deleteIngredient(deleting.id);
      toast.success(`${deleting.name} removed`);
      setDeleting(null);
      list.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Ingredient',
      sortKey: 'name',
      render: (i) => (
        <span className="inline-flex items-center gap-2 text-cream-50">
          {i.lowStock && <AlertTriangle size={15} className="text-warn-300" aria-label="Low stock" />}
          {i.name}
        </span>
      ),
    },
    {
      key: 'stock',
      label: 'In stock',
      sortKey: 'stock',
      align: 'right',
      render: (i) => <span className={i.lowStock ? 'text-warn-300' : ''}>{amount(i.stock, i.unit)}</span>,
    },
    { key: 'reorderLevel', label: 'Reorder below', align: 'right', render: (i) => amount(i.reorderLevel, i.unit) },
    {
      key: 'usedIn',
      label: 'Used in',
      align: 'right',
      render: (i) => `${i.usedIn} ${i.usedIn === 1 ? 'dish' : 'dishes'}`,
    },
    {
      key: 'actions',
      label: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (i) => (
        <span className="inline-flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => setRestocking(i)}>
            <PackagePlus size={15} aria-hidden="true" /> Restock
          </Button>
          {manager && (
            <>
              <button
                type="button"
                onClick={() => setEditing(i)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-cream-50"
                aria-label={`Edit ${i.name}`}
              >
                <Pencil size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDeleting(i)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-danger-300"
                aria-label={`Remove ${i.name}`}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </>
          )}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Stock"
        intro="Orders take ingredients out of stock using each dish's recipe. Cancelled orders put them back."
        actions={
          manager && (
            <Button onClick={() => setEditing(null)}>
              <Plus size={16} aria-hidden="true" /> Add ingredient
            </Button>
          )
        }
      />
      <FilterBar onReset={list.resetFilters}>
        <SearchFilter value={f.q} onChange={(v) => list.setFilter('q', v)} placeholder="Ingredient name" />
        <SelectFilter
          label="Unit"
          value={f.unit}
          onChange={(v) => list.setFilter('unit', v)}
          options={UNITS.map((u) => ({ value: u, label: UNIT_LABEL[u] }))}
        />
        <SelectFilter
          label="Level"
          value={f.lowStock}
          onChange={(v) => list.setFilter('lowStock', v)}
          all="Any"
          options={[{ value: 'true', label: 'Low stock only' }]}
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
            empty={list.loading ? 'Loading' : 'No ingredients match.'}
          />
          {list.pageInfo && <Pagination {...list.pageInfo} onPage={list.setPage} onSize={list.setSize} />}
        </>
      )}
      {editing !== undefined && (
        <IngredientForm
          ingredient={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            list.reload();
          }}
        />
      )}
      {restocking && (
        <RestockForm
          ingredient={restocking}
          onClose={() => setRestocking(null)}
          onSaved={() => {
            setRestocking(null);
            list.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Remove ${deleting?.name}?`}
        message="Only ingredients that no dish uses can be removed."
        confirmText="Remove"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
