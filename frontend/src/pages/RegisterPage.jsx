import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/endpoints.js';
import Button from '../components/Button.jsx';
import Field, { fieldProps } from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { confirmPassword, email, fromServer, fullName, password, phone } from '../utils/validators.js';
import AuthShell from './AuthShell.jsx';

const STEPS = ['About you', 'Your password'];

const validateStep = [
  (v) => ({ fullName: fullName(v.fullName), email: email(v.email), phone: phone(v.phone) }),
  (v) => ({ password: password(v.password), confirm: confirmPassword(v.confirm, v.password) }),
];

export default function RegisterPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const form = useForm({ fullName: '', email: '', phone: '', address: '', password: '', confirm: '' }, (v) =>
    validateStep[step](v),
  );

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.validateAll()) return;
    if (step === 0) {
      setStep(1);
      return;
    }
    setSubmitting(true);
    setServerError('');
    try {
      const { confirm, ...body } = form.values;
      await registerUser(body);
      await login(body.email, body.password);
      toast.success('Welcome to DineEase');
      navigate('/menu');
    } catch (err) {
      const fields = fromServer(err.fieldErrors);
      form.setErrors(fields);
      if (fields.email || fields.phone || fields.fullName) setStep(0);
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const f = form.values;
  const e = form.errors;

  return (
    <AuthShell
      title="Join us"
      intro="An account lets you order and follow your orders."
      footer={
        <>
          Already have one?{' '}
          <Link to="/login" className="font-medium text-gold-200 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <ol className="mb-6 flex gap-3 text-sm" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? 'step' : undefined}
            className={`flex-1 border-t-2 pt-2 ${i <= step ? 'border-gold-400 text-gold-200' : 'border-night-600 text-cream-500'}`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && (
          <p
            role="alert"
            className="rounded border border-danger-500/60 bg-danger-700/20 px-4 py-3 text-sm text-danger-300"
          >
            {serverError}
          </p>
        )}
        {step === 0 ? (
          <>
            <Field label="Full name" htmlFor="fullName" error={e.fullName}>
              <input
                {...fieldProps('fullName', e.fullName)}
                autoComplete="name"
                value={f.fullName}
                onChange={form.change('fullName')}
                onBlur={form.blur('fullName')}
              />
            </Field>
            <Field label="Email" htmlFor="email" error={e.email}>
              <input
                {...fieldProps('email', e.email)}
                type="email"
                autoComplete="email"
                value={f.email}
                onChange={form.change('email')}
                onBlur={form.blur('email')}
              />
            </Field>
            <Field
              label="Phone"
              htmlFor="phone"
              error={e.phone}
              hint="We call this number if there is a problem with your order."
            >
              <input
                {...fieldProps('phone', e.phone)}
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={f.phone}
                onChange={form.change('phone')}
                onBlur={form.blur('phone')}
              />
            </Field>
            <Field label="Address (optional)" htmlFor="address">
              <input
                {...fieldProps('address')}
                autoComplete="street-address"
                value={f.address}
                onChange={form.change('address')}
              />
            </Field>
          </>
        ) : (
          <>
            <Field
              label="Password"
              htmlFor="password"
              error={e.password}
              hint="At least 8 characters, with letters and numbers."
            >
              <input
                {...fieldProps('password', e.password)}
                type="password"
                autoComplete="new-password"
                value={f.password}
                onChange={form.change('password')}
                onBlur={form.blur('password')}
              />
            </Field>
            <Field label="Type it again" htmlFor="confirm" error={e.confirm}>
              <input
                {...fieldProps('confirm', e.confirm)}
                type="password"
                autoComplete="new-password"
                value={f.confirm}
                onChange={form.change('confirm')}
                onBlur={form.blur('confirm')}
              />
            </Field>
          </>
        )}
        <div className="flex gap-3">
          {step === 1 && (
            <Button variant="ghost" onClick={() => setStep(0)}>
              Back
            </Button>
          )}
          <Button type="submit" size="lg" loading={submitting} className="flex-1">
            {step === 0 ? 'Continue' : 'Create account'}
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
