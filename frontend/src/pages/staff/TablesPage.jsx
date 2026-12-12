import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { ErrorState } from '../../components/EmptyState.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { PageSpinner } from '../../components/Spinner.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { focusFirstError, fromServer } from '../../utils/validators.js';

const STATUS = {
  AVAILABLE: { label: 'Free', style: 'border-ok-300/50 text-ok-300' },
  OCCUPIED: { label: 'In use', style: 'border-gold-400 text-gold-200 bg-wine-900' },
  RESERVED: { label: 'Reserved', style: 'border-info-300/50 text-info-300' },
};

function TableForm({ table, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({
    code: table?.code || '',
    capacity: table?.capacity || 4,
    status: table?.status || 'AVAILABLE',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!values.code.trim()) found.code = 'Enter a table code';
    if (!(values.capacity >= 1 && values.capacity <= 20)) found.capacity = 'Between 1 and 20 seats';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    setSaving(true);
    try {
      if (table) await staff.updateTable(table.id, values);
      else await staff.createTable(values);
      toast.success(table ? 'Table updated' : 'Table added');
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
      title={table ? `Table ${table.code}` : 'New table'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="table-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="table-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" htmlFor="code" error={errors.code}>
          <input
            id="code"
            className="field uppercase"
            value={values.code}
            onChange={(e) => setValues({ ...values, code: e.target.value })}
            aria-invalid={Boolean(errors.code)}
          />
        </Field>
        <Field label="Seats" htmlFor="capacity" error={errors.capacity}>
          <input
            id="capacity"
            type="number"
            min={1}
            max={20}
            className="field"
            value={values.capacity}
            onChange={(e) => setValues({ ...values, capacity: Number(e.target.value) })}
            aria-invalid={Boolean(errors.capacity)}
          />
        </Field>
        {table && (
          <Field label="Status" htmlFor="status" className="sm:col-span-2">
            <select
              id="status"
              className="field"
              value={values.status}
              onChange={(e) => setValues({ ...values, status: e.target.value })}
            >
              {Object.entries(STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
        )}
      </form>
    </Modal>
  );
}

export default function TablesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const tables = useAsync(() => staff.tables(), []);
  const [editing, setEditing] = useState(undefined);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const manager = user.role === 'MANAGER';

  async function remove() {
    setBusy(true);
    try {
      await staff.deleteTable(deleting.id);
      toast.success(`Table ${deleting.code} removed`);
      setDeleting(null);
      tables.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (tables.loading && !tables.data) return <PageSpinner />;
  if (tables.error && !tables.data) return <ErrorState message={tables.error.message} onRetry={tables.reload} />;
  const counts = tables.data.reduce((acc, t) => ({ ...acc, [t.status]: (acc[t.status] || 0) + 1 }), {});

  return (
    <div>
      <PageHeader
        title="Tables"
        intro={`${counts.AVAILABLE || 0} free, ${counts.OCCUPIED || 0} in use, ${counts.RESERVED || 0} reserved.`}
        actions={
          manager && (
            <Button onClick={() => setEditing(null)}>
              <Plus size={16} aria-hidden="true" /> Add table
            </Button>
          )
        }
      />
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {tables.data.map((t) => (
          <li key={t.id} className={`rounded border p-4 ${STATUS[t.status].style}`}>
            <p className="display-caps text-3xl text-cream-50">{t.code}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-cream-400">
              <Users size={14} aria-hidden="true" /> {t.capacity} seats
            </p>
            <p className="mt-3 text-sm font-medium">{STATUS[t.status].label}</p>
            <div className="mt-3 flex gap-1">
              <button
                type="button"
                onClick={() => setEditing(t)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-cream-50"
                aria-label={`Edit table ${t.code}`}
              >
                <Pencil size={15} aria-hidden="true" />
              </button>
              {manager && (
                <button
                  type="button"
                  onClick={() => setDeleting(t)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded text-cream-400 hover:bg-night-800 hover:text-danger-300"
                  aria-label={`Remove table ${t.code}`}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {editing !== undefined && (
        <TableForm
          table={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            tables.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Remove table ${deleting?.code}?`}
        message="Guests will no longer be able to pick it at checkout. Past orders keep their table."
        confirmText="Remove"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
