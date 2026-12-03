export const required = (value, label) => (String(value ?? '').trim() ? '' : `Please enter ${label}`);

export function email(value) {
  if (!value.trim()) return 'Please enter your email';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Email format is invalid, for example name@gmail.com';
}

// Vietnamese phone number: 10 digits, starting with 0
export function phone(value) {
  if (!value.trim()) return 'Please enter your phone number';
  return /^0\d{9}$/.test(value.trim()) ? '' : 'Phone number must have 10 digits and start with 0';
}

export function password(value) {
  if (!value) return 'Please enter your password';
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Password must contain both letters and numbers';
  return '';
}

export const confirmPassword = (value, original) => (value === original ? '' : 'Password confirmation does not match');

export const fullName = (value) => {
  const v = value.trim();
  if (!v) return 'Please enter your full name';
  return v.length >= 2 ? '' : 'Full name must be at least 2 characters';
};

/** Convert the backend fieldErrors array [{field, message}] into an object { field: message } to attach to the inputs. */
export function fromServer(fieldErrors = []) {
  return Object.fromEntries(fieldErrors.map((e) => [e.field, e.message]));
}

/** Are there any errors? */
export const hasErrors = (errors) => Object.values(errors).some(Boolean);
