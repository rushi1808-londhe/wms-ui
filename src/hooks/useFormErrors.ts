import { useState } from 'react';
import { ApiError } from '../services/http';

/** Field and form errors from client checks or a 400/409 response; the entered values are kept. */
export function useFormErrors() {
  const [fields, setFields] = useState<Record<string, string>>({});
  const [form, setForm] = useState<string>();

  const fromApi = (error: unknown) => {
    if (error instanceof ApiError) {
      const mapped = Object.fromEntries(Object.entries(error.errors).map(([k, v]) => [k, v.join(' ')]));
      setFields(mapped);
      setForm(Object.keys(mapped).length ? undefined : error.message);
    } else {
      setForm('Something went wrong. Please try again.');
    }
  };
  const reset = () => { setFields({}); setForm(undefined); };
  return { fields, form, setFields, fromApi, reset };
}
