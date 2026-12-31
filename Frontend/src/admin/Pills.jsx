/** A row of filter buttons. `options` are [value, label] pairs. `onWhite` is for outside the coloured band. */
export default function Pills({ label, options, value, onChange, onWhite = false }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`min-h-11 cursor-pointer rounded-full border-2 border-current px-4 font-display font-bold hover:bg-black/8 ${onWhite ? 'aria-pressed:border-maroon-deep aria-pressed:bg-maroon-deep aria-pressed:text-white' : 'aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-maroon-deep'}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
