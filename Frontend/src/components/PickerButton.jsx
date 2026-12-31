import { FIELD } from './fieldStyle.js';

/** Names the popup like its control, which has a label from Field or its own aria-label. */
export const popupName = (id, { 'aria-label': label }) => (label ? { 'aria-label': label } : { 'aria-labelledby': `${id}-label` });

/** The closed state of a control that opens a popup. Its icon lies on a small plate that turns. */
export default function PickerButton({ icon: Icon, turn, popup, popupId, open, text, placeholder, className = FIELD, ...props }) {
  return (
    <button
      role="combobox"
      aria-haspopup={popup}
      aria-expanded={open}
      aria-controls={open ? popupId : undefined}
      className={`flex cursor-pointer items-center justify-between gap-1 text-left ${className}`}
      {...props}
      type="button"
    >
      <span className={`min-w-0 truncate ${text ? '' : 'text-ink-soft'}`}>{text || placeholder}</span>
      <span aria-hidden="true" className={`-my-1 -mr-2.5 grid size-8 shrink-0 place-items-center rounded-full bg-turmeric text-maroon-deep transition-transform duration-500 ease-bounce ${open ? turn : ''}`}>
        <Icon className="size-5" />
      </span>
    </button>
  );
}
