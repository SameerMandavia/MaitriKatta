import { useRef, useState } from 'react';

/** Values and errors of a form whose field names match `initial`. Attach `formRef` to the <form>. */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  /** Shows the errors and moves to the first one. Returns whether there were none. */
  const showErrors = (found = {}) => {
    setErrors(found);
    const first = Object.keys(initial).find((name) => found[name]);
    if (first) formRef.current?.elements[first]?.focus();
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
    setErrors({});
  };

  return { values, formRef, showErrors, field, checkbox, reset };
}
