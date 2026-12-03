import { useState } from 'react';
import { PageTitle } from '../components/SectionTitle.jsx';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Field, { inputClass } from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import * as v from '../utils/validators.js';

const validate = (values) => ({
  email: v.email(values.email),
  password: values.password ? '' : 'Please enter your password',
});

export default function LoginPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const form = useForm({ email: '', password: '' }, validate);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  // After logging in, go back to the page the user wanted (if redirected here from a protected page), otherwise go to the menu
  const destination = location.state?.from || '/menu';
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting || !form.validateAll()) return; // prevent multiple clicks and block submission while errors remain
    setSubmitting(true);
    setServerError('');
    try {
      const me = await login(form.values.email.trim(), form.values.password);
      toast.success(`Hello ${me.fullName || me.email}`);
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err.message); // keep the entered data, only show the error
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      {/* [UI REDESIGN] Page title in the template style: handwriting line + large heading with the last word in yellow (PageTitle). Original: bold green <h1>. */}
      <PageTitle script="Welcome Back">Login</PageTitle>
      <p className="mt-1 text-stone-600">
        Don't have an account?{' '}
        <Link to="/register" className="font-semibold text-brand-700 hover:underline">
          Sign up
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
        <Field label="Email" htmlFor="email" error={form.errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            className={inputClass(form.errors.email)}
            value={form.values.email}
            onChange={form.change('email')}
            onBlur={form.blur('email')}
            aria-invalid={Boolean(form.errors.email)}
            aria-describedby={form.errors.email ? 'email-error' : undefined}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={form.errors.password}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className={inputClass(form.errors.password)}
            value={form.values.password}
            onChange={form.change('password')}
            onBlur={form.blur('password')}
            aria-invalid={Boolean(form.errors.password)}
            aria-describedby={form.errors.password ? 'password-error' : undefined}
          />
        </Field>
        <Button type="submit" loading={submitting} className="w-full">
          Log in
        </Button>
      </form>
    </div>
  );
}
