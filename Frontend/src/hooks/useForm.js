import { useRef, useState } from 'react';

/**
 * Values and errors of a form whose field names match `initial`. Attach `formRef` to the <form>. `dirty` tells whether
 * something differs from the last time `markSaved` was called, or else from the start.
 */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  /** Shows the errors and moves to the first one. Returns whether there were none. */
  const showErrors = (found = {}) => {
    setErrors(found);
    const first = Object.keys(initial).find((name) => found[name]);
    const control = first && formRef.current?.elements[first];
    (control?.focus ? control : control?.[0])?.focus(); // several radio buttons share one name
    return !first;
  };

  const change = (name, value) => {
    setValues((old) => ({ ...old, [name]: value }));
    setErrors(({ [name]: _fixed, ...others }) => others);
  };

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => change(name, event.target.value),
  });

  const checkbox = (name) => ({
    name,
    checked: values[name],
    error: errors[name],
    onChange: (event) => change(name, event.target.checked),
  });

  const reset = () => {
    setValues(initial);
    setSaved(initial);
    setErrors({});
  };

  const dirty = Object.keys(saved).some((name) => values[name] !== saved[name]);
  return { values, formRef, showErrors, field, checkbox, reset, dirty, markSaved: () => setSaved(values) };
}
