import { Plus } from 'lucide-react';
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
import { ROLE_LABEL } from '../../layouts/navConfig.js';
import { formatDate } from '../../utils/voucher.js';
import { email, focusFirstError, fromServer, fullName, password, phone } from '../../utils/validators.js';
import { DateFilter, FilterBar, SearchFilter, SelectFilter, toOptions } from './Filters.jsx';

const STATUS_FILTER = { ACTIVE: 'Active', LOCKED: 'Locked out', DISABLED: 'Disabled' };

function statusOf(u) {
  if (!u.active) return <span className="text-cream-500">Disabled</span>;
  if (u.locked) return <span className="text-warn-300">Locked out</span>;
  return <span className="text-ok-300">Active</span>;
}

function UserForm({ person, onClose, onSaved }) {
  const toast = useToast();
  const [v, setV] = useState({
    fullName: person?.fullName || '',
    email: person?.email || '',
    phone: person?.phone || '',
    role: person?.role || 'COOK',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setV({ ...v, [key]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    const found = { fullName: fullName(v.fullName), phone: v.phone ? phone(v.phone) : '' };
    if (!person) {
      found.email = email(v.email);
      found.password = password(v.password);
    }
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      focusFirstError(found);
      return;
    }
    setSaving(true);
    try {
      if (person) await staff.updateUser(person.id, v);
      else await staff.createUser(v);
      toast.success(person ? 'Changes saved' : `${v.fullName} added`);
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
      title={person ? person.fullName : 'Add a person'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" form="user-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="fullName" error={errors.fullName} className="sm:col-span-2">
          <input
            id="fullName"
            className="field"
            value={v.fullName}
            onChange={set('fullName')}
            aria-invalid={Boolean(errors.fullName)}
          />
        </Field>
        <Field
          label="Email"
          htmlFor="email"
          error={errors.email}
          hint={person ? 'Email cannot be changed.' : undefined}
        >
          <input
            id="email"
            type="email"
            className="field"
            value={v.email}
            onChange={set('email')}
            readOnly={Boolean(person)}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Field label="Phone" htmlFor="phone" error={errors.phone}>
          <input
            id="phone"
            type="tel"
            className="field"
            value={v.phone}
            onChange={set('phone')}
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>
        <Field label="Role" htmlFor="role">
          <select id="role" className="field" value={v.role} onChange={set('role')}>
            {Object.entries(ROLE_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        {!person && (
          <Field
            label="First password"
            htmlFor="password"
            error={errors.password}
            hint="They can change it after signing in."
          >
            <input
              id="password"
              type="text"
              className="field"
              value={v.password}
              onChange={set('password')}
              aria-invalid={Boolean(errors.password)}
              autoComplete="off"
            />
          </Field>
        )}
      </form>
    </Modal>
  );
}

export default function UsersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const list = usePagedList(staff.users, { sort: 'createdAt,desc' });
  const [editing, setEditing] = useState(undefined);
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);
  const f = list.filters;

  async function changeStatus(person, body, message) {
    setBusy(true);
    try {
      await staff.setUserStatus(person.id, body);
      toast.success(message);
      setToggling(null);
      list.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    {
      key: 'fullName',
      label: 'Name',
      sortKey: 'fullName',
      render: (u) => <span className="text-cream-50">{u.fullName}</span>,
    },
    { key: 'email', label: 'Email', sortKey: 'email', className: 'text-cream-400' },
    { key: 'phone', label: 'Phone', render: (u) => u.phone || <span className="text-cream-500">None</span> },
    { key: 'role', label: 'Role', sortKey: 'role', render: (u) => ROLE_LABEL[u.role] },
    { key: 'createdAt', label: 'Joined', sortKey: 'createdAt', render: (u) => formatDate(u.createdAt) },
    { key: 'status', label: 'Status', render: statusOf },
    {
      key: 'actions',
      label: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (u) =>
        u.id === user.id ? (
          <span className="text-xs text-cream-500">You</span>
        ) : (
          <span className="inline-flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(u)}>
              Edit
            </Button>
            {u.locked && u.active && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => changeStatus(u, { unlock: true }, `${u.fullName} can sign in again`)}
              >
                Unlock
              </Button>
            )}
            <Button size="sm" variant={u.active ? 'quiet' : 'ghost'} onClick={() => setToggling(u)}>
              {u.active ? 'Disable' : 'Enable'}
            </Button>
          </span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="People"
        intro="Guests sign themselves up. Add staff here and give them a role."
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} aria-hidden="true" /> Add a person
          </Button>
        }
      />
      <FilterBar onReset={list.resetFilters}>
        <SearchFilter value={f.q} onChange={(v) => list.setFilter('q', v)} placeholder="Name, email or phone" />
        <SelectFilter
          label="Role"
          value={f.role}
          onChange={(v) => list.setFilter('role', v)}
          options={toOptions(ROLE_LABEL)}
        />
        <SelectFilter
          label="Status"
          value={f.status}
          onChange={(v) => list.setFilter('status', v)}
          options={toOptions(STATUS_FILTER)}
        />
        <SelectFilter
          label="Phone"
          value={f.hasPhone}
          onChange={(v) => list.setFilter('hasPhone', v)}
          all="Any"
          options={[
            { value: 'true', label: 'Has a phone' },
            { value: 'false', label: 'No phone' },
          ]}
        />
        <DateFilter label="Joined from" value={f.createdFrom} onChange={(v) => list.setFilter('createdFrom', v)} />
        <DateFilter label="Joined to" value={f.createdTo} onChange={(v) => list.setFilter('createdTo', v)} />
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
            empty={list.loading ? 'Loading' : 'Nobody matches these filters.'}
          />
          {list.pageInfo && <Pagination {...list.pageInfo} onPage={list.setPage} onSize={list.setSize} />}
        </>
      )}
      {editing !== undefined && (
        <UserForm
          person={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            list.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.active ? `Disable ${toggling?.fullName}?` : `Enable ${toggling?.fullName}?`}
        message={
          toggling?.active
            ? 'They will be signed out and cannot sign in until you enable the account again. Their orders and history stay.'
            : 'They will be able to sign in again.'
        }
        confirmText={toggling?.active ? 'Disable' : 'Enable'}
        danger={toggling?.active}
        loading={busy}
        onConfirm={() =>
          changeStatus(toggling, { active: !toggling.active }, toggling.active ? 'Account disabled' : 'Account enabled')
        }
        onCancel={() => setToggling(null)}
      />
    </div>
  );
}
