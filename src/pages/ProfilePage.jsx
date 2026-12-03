import { useEffect, useState } from 'react';
import { PageTitle } from '../components/SectionTitle.jsx';
import { getProfile, updateProfile } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import { ErrorState } from '../components/EmptyState.jsx';
import Field, { inputClass } from '../components/Field.jsx';
import { PageSpinner } from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useForm } from '../hooks/useForm.js';
import * as v from '../utils/validators.js';

const validate = (values) => ({
  fullName: v.fullName(values.fullName),
  phone: v.phone(values.phone),
  address: values.address.length > 255 ? 'Address can be at most 255 characters' : '',
});

/** Customer profile: view and edit full name, phone number and address. Email is read-only. */
export default function ProfilePage() {
  const { updateUser } = useAuth();
  const toast = useToast();
  const profile = useAsync(() => getProfile(), []);
  const form = useForm({ fullName: '', phone: '', address: '' }, validate);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const { setValues } = form;

  // When the profile has loaded, fill it into the form
  useEffect(() => {
    if (profile.data) {
      setValues({
        fullName: profile.data.fullName || '',
        phone: profile.data.phone || '',
        address: profile.data.address || '',
      });
    }
  }, [profile.data, setValues]);

  if (profile.error) return <ErrorState message={profile.error.message} onRetry={profile.reload} />;
  if (profile.loading && !profile.data) return <PageSpinner label="Loading profile..." />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || !form.validateAll()) return;
    setSaving(true);
    setServerError('');
    try {
      const saved = await updateProfile({
        fullName: form.values.fullName.trim(),
        phone: form.values.phone.trim(),
        address: form.values.address.trim(),
      });
      updateUser((u) => ({ ...u, ...saved })); // update the display name in the navigation bar
      toast.success('Your information has been saved');
    } catch (err) {
      form.setErrors((prev) => ({ ...prev, ...v.fromServer(err.fieldErrors) }));
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const text = (name, label, props = {}, hint) => (
    <Field label={label} htmlFor={name} error={form.errors[name]} hint={hint}>
      <input
        id={name}
        className={inputClass(form.errors[name])}
        value={form.values[name]}
        onChange={form.change(name)}
        onBlur={form.blur(name)}
        aria-invalid={Boolean(form.errors[name])}
        {...props}
      />
    </Field>
  );

  return (
    <div className="mx-auto max-w-xl">
      {/* Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Your Information">My Profile</PageTitle>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 space-y-5 rounded-2xl border border-stone-200 bg-white p-6"
      >
        {serverError && (
          <p role="alert" className="rounded-lg bg-danger-600/10 px-4 py-3 text-sm text-danger-700">
            {serverError}
          </p>
        )}
        <Field label="Email" htmlFor="profile-email" hint="Your email is used to log in, so it cannot be changed here.">
          <input
            id="profile-email"
            value={profile.data?.email || ''}
            disabled
            className={`${inputClass(false)} bg-stone-100 text-stone-500`}
          />
        </Field>
        {text('fullName', 'Full name', { type: 'text', autoComplete: 'name' })}
        {text(
          'phone',
          'Phone number',
          { type: 'tel', autoComplete: 'tel', inputMode: 'tel' },
          '10 digits, starting with 0',
        )}
        {text('address', 'Address (optional)', {
          type: 'text',
          autoComplete: 'street-address',
        })}
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      </form>
    </div>
  );
}
