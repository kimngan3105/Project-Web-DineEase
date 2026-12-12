import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { ROLE_LABEL } from '../../layouts/navConfig.js';
import { formatClock } from '../../utils/orderStatus.js';
import { focusFirstError, fromServer } from '../../utils/validators.js';

const DAY = 24 * 3600 * 1000;
const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function ShiftForm({ shift, day, people, onClose, onSaved, onDelete }) {
  const toast = useToast();
  const start = shift ? new Date(shift.startAt) : null;
  const end = shift ? new Date(shift.endAt) : null;
  const [v, setV] = useState({
    userId: shift?.userId || '',
    date: shift ? dateKey(start) : day,
    from: shift ? formatClock(shift.startAt) : '08:00',
    to: shift ? formatClock(end) : '16:00',
    note: shift?.note || '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setV({ ...v, [key]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!v.userId) found.userId = 'Choose a person';
    if (v.to <= v.from) found.endAt = 'End must be after the start';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const body = {
        userId: Number(v.userId),
        startAt: new Date(`${v.date}T${v.from}`).toISOString(),
        endAt: new Date(`${v.date}T${v.to}`).toISOString(),
        note: v.note,
      };
      if (shift) await staff.updateShift(shift.id, body);
      else await staff.createShift(body);
      toast.success('Shift saved');
      onSaved();
    } catch (err) {
      setErrors(fromServer(err.fieldErrors));
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={shift ? 'Edit shift' : 'New shift'}
      onClose={onClose}
      footer={
        <>
          {shift && (
            <Button variant="danger" className="mr-auto" onClick={() => onDelete(shift)}>
              Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="shift-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="shift-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-3">
        {formError && (
          <p
            role="alert"
            className="rounded border border-danger-500/60 bg-danger-700/20 px-3 py-2 text-sm text-danger-300 sm:col-span-3"
          >
            {formError}
          </p>
        )}
        <Field label="Person" htmlFor="userId" error={errors.userId} className="sm:col-span-3">
          <select
            id="userId"
            className="field"
            value={v.userId}
            onChange={set('userId')}
            aria-invalid={Boolean(errors.userId)}
          >
            <option value="">Choose</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}, {ROLE_LABEL[p.role].toLowerCase()}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date" htmlFor="date">
          <input id="date" type="date" className="field" value={v.date} onChange={set('date')} />
        </Field>
        <Field label="From" htmlFor="from">
          <input id="from" type="time" step={900} className="field" value={v.from} onChange={set('from')} />
        </Field>
        <Field label="To" htmlFor="to" error={errors.endAt}>
          <input
            id="to"
            type="time"
            step={900}
            className="field"
            value={v.to}
            onChange={set('to')}
            aria-invalid={Boolean(errors.endAt)}
          />
        </Field>
        <Field label="Note" htmlFor="note" className="sm:col-span-3">
          <input id="note" className="field" value={v.note} onChange={set('note')} maxLength={255} />
        </Field>
      </form>
    </Modal>
  );
}

export default function ShiftsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const manager = user.role === 'MANAGER';
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(weekStart.getTime() + i * DAY)), [weekStart]);
  const from = dateKey(days[0]);
  const to = dateKey(days[6]);
  const shifts = useAsync(() => staff.shifts({ from, to, userId: manager ? undefined : user.id }), [from, to]);
  const people = useAsync(
    () => (manager ? staff.users({ size: 100, sort: 'fullName,asc' }) : Promise.resolve({ content: [] })),
    [],
  );
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const staffList = (people.data?.content || []).filter((p) => p.role !== 'CUSTOMER' && p.active);
  const today = dateKey(new Date());

  async function remove() {
    setBusy(true);
    try {
      await staff.deleteShift(deleting.id);
      toast.success('Shift deleted');
      setDeleting(null);
      setEditing(null);
      shifts.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const range = `${days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <div>
      <PageHeader
        title={manager ? 'Shifts' : 'My shifts'}
        intro={manager ? 'A person cannot have two shifts that overlap. Shifts are at most 12 hours.' : undefined}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekStart(new Date(weekStart.getTime() - 7 * DAY))}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded border border-night-600 text-cream-200 hover:border-gold-500"
              aria-label="Previous week"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <p className="min-w-44 text-center text-sm text-cream-200 tabular-nums">{range}</p>
            <button
              type="button"
              onClick={() => setWeekStart(new Date(weekStart.getTime() + 7 * DAY))}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded border border-night-600 text-cream-200 hover:border-gold-500"
              aria-label="Next week"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            {manager && (
              <Button onClick={() => setEditing({ day: dateKey(new Date()) })}>
                <Plus size={16} aria-hidden="true" /> Add shift
              </Button>
            )}
          </div>
        }
      />
      {shifts.loading && !shifts.data ? (
        <PageSpinner />
      ) : shifts.error && !shifts.data ? (
        <ErrorState message={shifts.error.message} onRetry={shifts.reload} />
      ) : (
        <div className="grid gap-px overflow-hidden rounded border border-night-700 bg-night-700 md:grid-cols-7">
          {days.map((d) => {
            const key = dateKey(d);
            const list = shifts.data.filter((s) => dateKey(new Date(s.startAt)) === key);
            return (
              <section
                key={key}
                aria-label={d.toDateString()}
                className={`min-h-48 bg-night-900 p-3 ${key === today ? 'bg-wine-950' : ''}`}
              >
                <div className="mb-3 flex items-baseline justify-between">
                  <p className={`text-sm ${key === today ? 'text-gold-200' : 'text-cream-400'}`}>
                    {d.toLocaleDateString('en-GB', { weekday: 'short' })}{' '}
                    <span className="text-cream-50 tabular-nums">{d.getDate()}</span>
                  </p>
                  {manager && (
                    <button
                      type="button"
                      onClick={() => setEditing({ day: key })}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-cream-500 hover:bg-night-800 hover:text-gold-200"
                      aria-label={`Add shift on ${d.toDateString()}`}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <ul className="space-y-2">
                  {list.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        disabled={!manager}
                        onClick={() => setEditing({ shift: s })}
                        className="w-full cursor-pointer rounded border-l-2 border-gold-500 bg-night-800 px-2 py-1.5 text-left hover:bg-night-700 disabled:cursor-default"
                      >
                        <p className="text-xs text-cream-400 tabular-nums">
                          {formatClock(s.startAt)}–{formatClock(s.endAt)}
                        </p>
                        <p className="truncate text-sm text-cream-50">{s.userName}</p>
                        <p className="text-xs text-gold-500">{ROLE_LABEL[s.userRole]}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {editing && (
        <ShiftForm
          shift={editing.shift}
          day={editing.day}
          people={staffList}
          onClose={() => setEditing(null)}
          onDelete={setDeleting}
          onSaved={() => {
            setEditing(null);
            shifts.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this shift?"
        message={`${deleting?.userName}, ${formatClock(deleting?.startAt)}–${formatClock(deleting?.endAt)}.`}
        confirmText="Delete"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
