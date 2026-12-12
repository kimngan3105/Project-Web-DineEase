import { Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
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
import { useAsync } from '../../hooks/useAsync.js';
import { usePagedList } from '../../hooks/usePagedList.js';
import { formatVND } from '../../utils/orderStatus.js';
import { focusFirstError, fromServer } from '../../utils/validators.js';
import { FilterBar, SearchFilter, SelectFilter } from './Filters.jsx';

function DishForm({ dish, categories, ingredients, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({
    name: dish?.name || '',
    nameVi: dish?.nameVi || '',
    categoryId: dish?.categoryId || '',
    price: dish?.price ?? '',
    description: dish?.description || '',
    imageUrl: dish?.imageUrl || '',
    available: dish?.manuallyAvailable ?? true,
    recipe: dish?.recipe?.map((r) => ({ ingredientId: r.ingredientId, quantity: r.quantity })) || [],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) =>
    setValues({ ...values, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const unitOf = (id) => ingredients.find((i) => i.id === Number(id))?.unit || '';

  function setLine(index, patch) {
    setValues({ ...values, recipe: values.recipe.map((r, i) => (i === index ? { ...r, ...patch } : r)) });
  }

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!values.name.trim()) found.name = 'Enter a dish name';
    if (!values.categoryId) found.categoryId = 'Choose a category';
    if (values.price === '' || Number(values.price) < 0) found.price = 'Enter a price of 0 or more';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...values,
        categoryId: Number(values.categoryId),
        price: Number(values.price),
        recipe: values.recipe
          .filter((r) => r.ingredientId && Number(r.quantity) > 0)
          .map((r) => ({ ingredientId: Number(r.ingredientId), quantity: Number(r.quantity) })),
      };
      if (dish) await staff.updateMenuItem(dish.id, body);
      else await staff.createMenuItem(body);
      toast.success(dish ? 'Dish saved' : 'Dish added');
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
      title={dish ? dish.name : 'New dish'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="dish-form" loading={saving}>
            Save dish
          </Button>
        </>
      }
    >
      <form id="dish-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="English name" htmlFor="name" error={errors.name}>
          <input
            id="name"
            className="field"
            value={values.name}
            onChange={set('name')}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field label="Vietnamese name" htmlFor="nameVi" hint="Shown under the English name on the menu.">
          <input id="nameVi" lang="vi" className="field" value={values.nameVi} onChange={set('nameVi')} />
        </Field>
        <Field label="Category" htmlFor="categoryId" error={errors.categoryId}>
          <select
            id="categoryId"
            className="field"
            value={values.categoryId}
            onChange={set('categoryId')}
            aria-invalid={Boolean(errors.categoryId)}
          >
            <option value="">Choose</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price, VND" htmlFor="price" error={errors.price}>
          <input
            id="price"
            type="number"
            min={0}
            step={1000}
            className="field tabular-nums"
            value={values.price}
            onChange={set('price')}
            aria-invalid={Boolean(errors.price)}
          />
        </Field>
        <Field label="Description" htmlFor="description" className="sm:col-span-2">
          <textarea
            id="description"
            rows={2}
            className="field resize-y"
            value={values.description}
            onChange={set('description')}
          />
        </Field>
        <label className="flex items-center gap-3 text-sm text-cream-200 sm:col-span-2">
          <input
            type="checkbox"
            checked={values.available}
            onChange={set('available')}
            className="h-4 w-4 accent-[var(--color-gold-400)]"
          />
          On sale. Even when ticked, the dish shows as sold out if an ingredient runs short.
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium text-cream-50">Recipe, per portion</legend>
          <p className="mb-3 text-sm text-cream-400">Used to take ingredients out of stock when an order is placed.</p>
          <ul className="space-y-2">
            {values.recipe.map((line, index) => (
              <li key={index} className="flex items-center gap-2">
                <select
                  aria-label="Ingredient"
                  className="field flex-1"
                  value={line.ingredientId}
                  onChange={(e) => setLine(index, { ingredientId: Number(e.target.value) })}
                >
                  <option value="">Choose an ingredient</option>
                  {ingredients.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Quantity"
                  type="number"
                  min={0}
                  step="0.005"
                  className="field !w-28 tabular-nums"
                  value={line.quantity}
                  onChange={(e) => setLine(index, { quantity: e.target.value })}
                />
                <span className="w-12 text-xs text-cream-400">{unitOf(line.ingredientId)}</span>
                <button
                  type="button"
                  onClick={() => setValues({ ...values, recipe: values.recipe.filter((_, i) => i !== index) })}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded text-cream-400 hover:text-danger-300"
                  aria-label="Remove ingredient"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setValues({ ...values, recipe: [...values.recipe, { ingredientId: '', quantity: '' }] })}
          >
            <Plus size={15} aria-hidden="true" /> Add ingredient
          </Button>
        </fieldset>
      </form>
    </Modal>
  );
}

export default function MenuItemsPage() {
  const toast = useToast();
  const list = usePagedList(staff.menuItems, { sort: 'name,asc' });
  const categories = useAsync(() => staff.categories(), []);
  const ingredients = useAsync(() => staff.ingredients({ all: 'true' }), []);
  const [editing, setEditing] = useState(undefined);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const f = list.filters;
  const deleted = f.status === 'DELETED';

  async function open(row) {
    try {
      setEditing(await staff.menuItem(row.id));
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function toggle(row) {
    try {
      await staff.setAvailability(row.id, !row.manuallyAvailable);
      list.reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function restore(row) {
    try {
      await staff.restoreMenuItem(row.id);
      toast.success(`${row.name} is back on the menu`);
      list.reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await staff.deleteMenuItem(deleting.id);
      toast.success(`${deleting.name} removed from the menu`);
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
      label: 'Dish',
      sortKey: 'name',
      render: (m) => (
        <span>
          <span className="block text-cream-50">{m.name}</span>
          {m.nameVi && (
            <span lang="vi" className="block text-xs text-cream-500">
              {m.nameVi}
            </span>
          )}
        </span>
      ),
    },
    { key: 'categoryName', label: 'Category', sortKey: 'categoryName' },
    { key: 'price', label: 'Price', sortKey: 'price', align: 'right', render: (m) => formatVND(m.price) },
    {
      key: 'available',
      label: 'On sale',
      render: (m) =>
        deleted ? (
          <span className="text-cream-500">Removed</span>
        ) : (
          <label className="inline-flex cursor-pointer items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={m.manuallyAvailable}
              onChange={() => toggle(m)}
              className="h-4 w-4 accent-[var(--color-gold-400)]"
              aria-label={`${m.name} on sale`}
            />
            {m.manuallyAvailable && !m.available ? (
              <span className="text-xs text-danger-300">Out of stock</span>
            ) : (
              <span className="text-xs text-cream-400">{m.manuallyAvailable ? 'Yes' : 'No'}</span>
            )}
          </label>
        ),
    },
    {
      key: 'actions',
      label: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (m) =>
        deleted ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              restore(m);
            }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Restore
          </Button>
        ) : (
          <span className="inline-flex gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                open(m);
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-cream-50"
              aria-label={`Edit ${m.name}`}
            >
              <Pencil size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDeleting(m);
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-danger-300"
              aria-label={`Remove ${m.name}`}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Dishes"
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} aria-hidden="true" /> Add dish
          </Button>
        }
      />
      <FilterBar onReset={list.resetFilters}>
        <SearchFilter value={f.q} onChange={(v) => list.setFilter('q', v)} placeholder="English or Vietnamese name" />
        <SelectFilter
          label="Category"
          value={f.categoryId}
          onChange={(v) => list.setFilter('categoryId', v)}
          options={(categories.data || []).map((c) => ({ value: c.id, label: c.name }))}
        />
        <SelectFilter
          label="Availability"
          value={f.available}
          onChange={(v) => list.setFilter('available', v)}
          options={[
            { value: 'true', label: 'Can be ordered' },
            { value: 'false', label: 'Not orderable' },
          ]}
        />
        <label className="block w-32">
          <span className="mb-1.5 block text-xs text-cream-400">Min price</span>
          <input
            type="number"
            min={0}
            step={5000}
            className="field"
            value={f.minPrice || ''}
            onChange={(e) => list.setFilter('minPrice', e.target.value)}
          />
        </label>
        <label className="block w-32">
          <span className="mb-1.5 block text-xs text-cream-400">Max price</span>
          <input
            type="number"
            min={0}
            step={5000}
            className="field"
            value={f.maxPrice || ''}
            onChange={(e) => list.setFilter('maxPrice', e.target.value)}
          />
        </label>
        <SelectFilter
          label="Show"
          value={f.status}
          onChange={(v) => list.setFilter('status', v)}
          all="On the menu"
          options={[{ value: 'DELETED', label: 'Removed dishes' }]}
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
            onRowClick={deleted ? undefined : open}
            empty={list.loading ? 'Loading' : 'No dishes match these filters.'}
          />
          {list.pageInfo && <Pagination {...list.pageInfo} onPage={list.setPage} onSize={list.setSize} />}
        </>
      )}
      {editing !== undefined && categories.data && ingredients.data && (
        <DishForm
          dish={editing}
          categories={categories.data.filter((c) => c.active || c.id === editing?.categoryId)}
          ingredients={ingredients.data}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            list.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Remove ${deleting?.name}?`}
        message="Guests stop seeing it. Past orders keep it, and you can restore it later from Show: Removed dishes."
        confirmText="Remove"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
