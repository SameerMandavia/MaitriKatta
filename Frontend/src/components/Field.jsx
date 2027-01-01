import { useId } from 'react';
import DateField from './DateField.jsx';
import { FIELD } from './fieldStyle.js';
import PasswordInput from './PasswordInput.jsx';
import SearchField from './SearchField.jsx';

const OWN_CONTROLS = { date: DateField, password: PasswordInput, search: SearchField };

/** A labelled control with its hint and error. `as` is an input unless it says otherwise, such as "textarea" or Dropdown. */
export default function Field({ label, hint, error, as, type, ...props }) {
  const id = useId();
  const Own = as ? null : OWN_CONTROLS[type];
  const Control = as ?? Own ?? 'input';
  return (
    <div>
      <label id={`${id}-label`} htmlFor={id} className="mb-1 block font-display font-bold">{label}</label>
      <Control
        id={id}
        type={Own ? undefined : type}
        aria-invalid={Boolean(error)}
        aria-describedby={[error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}
        className={FIELD}
        {...props}
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-base leading-snug">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 font-semibold text-chilli">{error}</p>}
    </div>
  );
}
