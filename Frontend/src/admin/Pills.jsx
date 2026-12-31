import { SEGMENT, SEGMENTS } from './buttons.js';

/** A row of filter buttons. `options` are [value, label] pairs. */
export default function Pills({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className={SEGMENTS}>
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={SEGMENT}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
