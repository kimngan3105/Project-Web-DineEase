import { useState } from 'react';
import { focusFirstError, hasErrors } from '../utils/validators.js';

export function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const change = (name) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    const next = { ...values, [name]: value };
    setValues(next);
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validate(next)[name] || '' }));
  };

  const blur = (name) => () => {
    if (!touched[name] && !String(values[name] ?? '').trim()) return;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(values)[name] || '' }));
  };

  const validateAll = () => {
    const all = validate(values);
    setErrors(all);
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
    if (hasErrors(all)) focusFirstError(all);
    return !hasErrors(all);
  };

  return { values, setValues, errors, setErrors, change, blur, validateAll };
}
