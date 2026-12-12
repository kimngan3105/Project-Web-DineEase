import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { USE_MOCK } from '../api/client.js';
import Button from '../components/Button.jsx';
import Field, { fieldProps } from '../components/Field.jsx';
import { STAFF_ROLES, useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { STAFF_HOME } from '../layouts/navConfig.js';
import { email } from '../utils/validators.js';
import AuthShell from './AuthShell.jsx';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'ha.nguyen@example.com' },
  { label: 'Cook', email: 'tam.staff@dineease.vn' },
  { label: 'Cashier', email: 'lan.staff@dineease.vn' },
  { label: 'Manager', email: 'admin@dineease.vn' },
];

const validate = (v) => ({ email: email(v.email), password: v.password ? '' : 'Enter your password' });

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const form = useForm({ email: '', password: '' }, validate);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={STAFF_ROLES.includes(user.role) ? STAFF_HOME[user.role] : '/'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.validateAll()) return;
    setSubmitting(true);
    setServerError('');
    try {
      const me = await login(form.values.email.trim(), form.values.password);
      const target = STAFF_ROLES.includes(me.role) ? STAFF_HOME[me.role] : location.state?.from || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      intro="Customers and staff use the same page."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-gold-200 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && (
          <p
            role="alert"
            className="rounded border border-danger-500/60 bg-danger-700/20 px-4 py-3 text-sm text-danger-300"
          >
            {serverError}
          </p>
        )}
        <Field label="Email" htmlFor="email" error={form.errors.email}>
          <input
            {...fieldProps('email', form.errors.email)}
            type="email"
            autoComplete="email"
            value={form.values.email}
            onChange={form.change('email')}
            onBlur={form.blur('email')}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={form.errors.password}>
          <input
            {...fieldProps('password', form.errors.password)}
            type="password"
            autoComplete="current-password"
            value={form.values.password}
            onChange={form.change('password')}
            onBlur={form.blur('password')}
          />
        </Field>
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>
      {USE_MOCK && (
        <div className="mt-8 border-t border-wine-700 pt-5">
          <p className="text-sm text-cream-400">Demo accounts, password Password123</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => form.setValues({ email: a.email, password: 'Password123' })}
                className="min-h-10 cursor-pointer rounded border border-night-600 text-sm text-cream-200 hover:border-gold-500 hover:text-gold-200"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
