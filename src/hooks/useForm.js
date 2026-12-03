import { useState } from 'react';
import { hasErrors } from '../utils/validators.js';

/**
 * Manages a form: values, per-field errors, validation on blur and on submit.
 * validate(values) returns an object { fieldName: 'error message' } containing only the invalid fields.
 * An error only shows after the user has left that field (or pressed submit), so no error appears before they have had a chance to type.
 */
export function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const change = (name) => (event) => {
    const value = event.target.value;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate({ ...values, [name]: value })[name] || '' }));
    }
  };

  const blur = (name) => () => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(values)[name] || '' }));
  };

  /** Validate the whole form on submit. Returns true if valid. */
  const validateAll = () => {
    const all = validate(values);
    setErrors(all);
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
    return !hasErrors(all);
  };

  return { values, setValues, errors, setErrors, change, blur, validateAll };
}
