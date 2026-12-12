import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { fromServer } from '../../utils/validators.js';

function CategoryForm({ category, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({
    name: category?.name || '',
    description: category?.description || '',
    sortOrder: category?.sortOrder || '',
    active: category?.active ?? true,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!values.name.trim()) {
      setErrors({ name: 'Enter a name' });
      return;
    }
    setSaving(true);
    try {
      const body = { ...values, sortOrder: values.sortOrder === '' ? null : Number(values.sortOrder) };
      if (category) await staff.updateCategory(category.id, body);
      else await staff.createCategory(body);
      toast.success('Category saved');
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
      title={category ? category.name : 'New category'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="category-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Name" htmlFor="name" error={errors.name}>
          <input
            id="name"
            className="field"
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field label="Short description" htmlFor="description">
          <textarea
            id="description"
            rows={2}
            className="field resize-y"
            value={values.description}
            onChange={(e) => setValues({ ...values, description: e.target.value })}
          />
        </Field>
        <Field label="Position on the menu" htmlFor="sortOrder" hint="Lower numbers come first.">
          <input
            id="sortOrder"
            type="number"
            min={1}
            className="field !w-32"
            value={values.sortOrder}
            onChange={(e) => setValues({ ...values, sortOrder: e.target.value })}
          />
        </Field>
        {category && (
          <label className="flex items-center gap-3 text-sm text-cream-200">
            <input
              type="checkbox"
              checked={values.active}
              onChange={(e) => setValues({ ...values, active: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-gold-400)]"
            />
            Shown to guests
          </label>
        )}
      </form>
    </Modal>
  );
}

export default function CategoriesPage() {
  const toast = useToast();
  const categories = useAsync(() => staff.categories(), []);
  const [editing, setEditing] = useState(undefined);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await staff.deleteCategory(deleting.id);
      toast.success(`${deleting.name} hidden`);
      setDeleting(null);
      categories.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    { key: 'sortOrder', label: '#', render: (c) => <span className="text-cream-400 tabular-nums">{c.sortOrder}</span> },
    { key: 'name', label: 'Name', render: (c) => <span className="text-cream-50">{c.name}</span> },
    { key: 'description', label: 'Description', className: 'max-w-md text-cream-400' },
    { key: 'itemCount', label: 'Dishes', align: 'right' },
    {
      key: 'active',
      label: 'Shown',
      render: (c) => (c.active ? 'Yes' : <span className="text-cream-500">Hidden</span>),
    },
    {
      key: 'actions',
      label: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (c) => (
        <span className="inline-flex gap-1">
          <button
            type="button"
            onClick={() => setEditing(c)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-cream-50"
            aria-label={`Edit ${c.name}`}
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
          {c.active && (
            <button
              type="button"
              onClick={() => setDeleting(c)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-danger-300"
              aria-label={`Hide ${c.name}`}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          )}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Categories"
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} aria-hidden="true" /> Add category
          </Button>
        }
      />
      {categories.error && !categories.data ? (
        <ErrorState message={categories.error.message} onRetry={categories.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={categories.data || []}
          empty={categories.loading ? 'Loading' : 'No categories yet.'}
        />
      )}
      {editing !== undefined && (
        <CategoryForm
          category={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            categories.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Hide ${deleting?.name}?`}
        message="Only empty categories can be hidden. Move its dishes to another category first."
        confirmText="Hide"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
