import { useState } from 'react';
import { PageTitle } from '../components/SectionTitle.jsx';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import Field, { inputClass } from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import * as v from '../utils/validators.js';

// Validation rules for each field. Each function returns a specific error message or an empty string.
const validate = (values) => ({
  fullName: v.fullName(values.fullName),
  email: v.email(values.email),
  phone: v.phone(values.phone),
  password: v.password(values.password),
  confirmPassword: v.confirmPassword(values.confirmPassword, values.password),
});

export default function RegisterPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useForm({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' }, validate);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting || !form.validateAll()) return;
    setSubmitting(true);
    setServerError('');
    const { fullName, email, phone, password } = form.values;
    try {
      await registerUser({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
    } catch (err) {
      // Per-field errors from the backend (for example email already exists) are attached directly to the matching field
      form.setErrors((prev) => ({ ...prev, ...v.fromServer(err.fieldErrors) }));
      setServerError(err.message);
      setSubmitting(false);
      return;
    }
    try {
      await login(email.trim(), password); // log in automatically right after registering
      toast.success('Registration successful. Welcome to DineEase!');
      navigate('/menu', { replace: true });
    } catch {
      toast.success('Registration successful. Please log in to continue.');
      navigate('/login', { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  const field = (name, label, props = {}, hint) => (
    <Field label={label} htmlFor={name} error={form.errors[name]} hint={hint}>
      <input
        id={name}
        className={inputClass(form.errors[name])}
        value={form.values[name]}
        onChange={form.change(name)}
        onBlur={form.blur(name)}
        aria-invalid={Boolean(form.errors[name])}
        aria-describedby={form.errors[name] ? `${name}-error` : undefined}
        {...props}
      />
    </Field>
  );

  return (
    <div className="mx-auto max-w-md">
      {/* Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Join Us">Create Account</PageTitle>
      <p className="mt-1 text-stone-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>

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
        {field('fullName', 'Full name', { type: 'text', autoComplete: 'name' })}
        {field('email', 'Email', {
          type: 'email',
          autoComplete: 'email',
          inputMode: 'email',
        })}
        {field(
          'phone',
          'Phone number',
          { type: 'tel', autoComplete: 'tel', inputMode: 'tel' },
          '10 digits, starting with 0',
        )}
        {field(
          'password',
          'Password',
          { type: 'password', autoComplete: 'new-password' },
          'At least 8 characters, including letters and numbers',
        )}
        {field('confirmPassword', 'Confirm password', {
          type: 'password',
          autoComplete: 'new-password',
        })}
        <Button type="submit" loading={submitting} className="w-full">
          Sign up
        </Button>
      </form>
    </div>
  );
}
