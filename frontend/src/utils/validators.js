export const required = (value, label) => (String(value ?? '').trim() ? '' : `Enter ${label}`);

export function email(value) {
  if (!value.trim()) return 'Enter your email';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Use an email like name@gmail.com';
}

export function phone(value) {
  if (!value.trim()) return 'Enter a phone number';
  return /^0\d{9}$/.test(value.trim()) ? '' : 'Phone numbers have 10 digits and start with 0';
}

export function password(value) {
  if (!value) return 'Enter a password';
  if (value.length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use both letters and numbers';
  return '';
}

export const confirmPassword = (value, original) => (value === original ? '' : 'The two passwords do not match');

export function fullName(value) {
  const v = value.trim();
  if (!v) return 'Enter your full name';
  return v.length >= 2 ? '' : 'Use at least 2 characters';
}

export function fromServer(fieldErrors = []) {
  return Object.fromEntries(fieldErrors.map((e) => [e.field, e.message]));
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);

export function focusFirstError(errors) {
  const key = Object.keys(errors).find((k) => errors[k]);
  if (key) requestAnimationFrame(() => document.getElementById(key)?.focus());
}
