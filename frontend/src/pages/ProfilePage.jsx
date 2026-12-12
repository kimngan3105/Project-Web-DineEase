import { useState } from 'react';
import { changePassword, updateProfile } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import Field, { fieldProps } from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { confirmPassword, fromServer, fullName, password, phone } from '../utils/validators.js';

function DetailsForm() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const form = useForm(
    { fullName: user.fullName || '', phone: user.phone || '', address: user.address || '' },
    (v) => ({ fullName: fullName(v.fullName), phone: phone(v.phone) }),
  );

  async function submit(event) {
    event.preventDefault();
    if (!form.validateAll()) return;
    setSaving(true);
    try {
      updateUser(await updateProfile(form.values));
      toast.success('Details saved');
    } catch (err) {
      form.setErrors(fromServer(err.fieldErrors));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <h2 className="display-caps text-3xl">Your details</h2>
      <Field label="Email" htmlFor="emailRo" hint="Email cannot be changed.">
        <input id="emailRo" className="field opacity-60" value={user.email} readOnly />
      </Field>
      <Field label="Full name" htmlFor="fullName" error={form.errors.fullName}>
        <input
          {...fieldProps('fullName', form.errors.fullName)}
          value={form.values.fullName}
          onChange={form.change('fullName')}
          onBlur={form.blur('fullName')}
        />
      </Field>
      <Field label="Phone" htmlFor="phone" error={form.errors.phone}>
        <input
          {...fieldProps('phone', form.errors.phone)}
          type="tel"
          value={form.values.phone}
          onChange={form.change('phone')}
          onBlur={form.blur('phone')}
        />
      </Field>
      <Field label="Address" htmlFor="address">
        <input {...fieldProps('address')} value={form.values.address} onChange={form.change('address')} />
      </Field>
      <Button type="submit" loading={saving}>
        Save details
      </Button>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const form = useForm({ currentPassword: '', newPassword: '', confirm: '' }, (v) => ({
    currentPassword: v.currentPassword ? '' : 'Enter your current password',
    newPassword: password(v.newPassword),
    confirm: confirmPassword(v.confirm, v.newPassword),
  }));

  async function submit(event) {
    event.preventDefault();
    if (!form.validateAll()) return;
    setSaving(true);
    try {
      await changePassword({ currentPassword: form.values.currentPassword, newPassword: form.values.newPassword });
      form.setValues({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed');
    } catch (err) {
      form.setErrors(fromServer(err.fieldErrors));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <h2 className="display-caps text-3xl">Password</h2>
      <Field label="Current password" htmlFor="currentPassword" error={form.errors.currentPassword}>
        <input
          {...fieldProps('currentPassword', form.errors.currentPassword)}
          type="password"
          autoComplete="current-password"
          value={form.values.currentPassword}
          onChange={form.change('currentPassword')}
          onBlur={form.blur('currentPassword')}
        />
      </Field>
      <Field
        label="New password"
        htmlFor="newPassword"
        error={form.errors.newPassword}
        hint="At least 8 characters, with letters and numbers."
      >
        <input
          {...fieldProps('newPassword', form.errors.newPassword)}
          type="password"
          autoComplete="new-password"
          value={form.values.newPassword}
          onChange={form.change('newPassword')}
          onBlur={form.blur('newPassword')}
        />
      </Field>
      <Field label="Type it again" htmlFor="confirm" error={form.errors.confirm}>
        <input
          {...fieldProps('confirm', form.errors.confirm)}
          type="password"
          autoComplete="new-password"
          value={form.values.confirm}
          onChange={form.change('confirm')}
          onBlur={form.blur('confirm')}
        />
      </Field>
      <Button type="submit" variant="secondary" loading={saving}>
        Change password
      </Button>
    </form>
  );
}

export default function ProfilePage() {
  return (
    <div>
      <PageHeader title="Profile" />
      <div className="grid gap-14 lg:grid-cols-2">
        <DetailsForm />
        <PasswordForm />
      </div>
    </div>
  );
}
