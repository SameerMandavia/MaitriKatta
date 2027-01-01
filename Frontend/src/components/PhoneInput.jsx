import { FIELD } from './fieldStyle.js';

/** An Indian mobile number. The country code is already there, and is taken off a number that is pasted or filled in with it. */
export default function PhoneInput({ onChange, ...props }) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-3 left-4 flex items-center border-r border-coal/20 pr-3 font-bold">+91</span>
      <input
        {...props}
        type="tel"
        onChange={({ target }) => onChange({ target: { value: target.value.replace(/^\s*\+91[\s-]*/, '') } })}
        className={`${FIELD} pl-18`}
      />
    </div>
  );
}
