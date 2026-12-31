import { Search, X } from 'lucide-react';
import { useRef } from 'react';
import { FIELD } from './fieldStyle.js';

export default function SearchField({ value, onChange, className = FIELD, ...props }) {
  const input = useRef(null);
  return (
    <div className="relative">
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" />
      <input {...props} ref={input} type="search" value={value} onChange={onChange} className={`${className} pr-12! pl-12! placeholder:text-ink-soft`} />
      {value && (
        <button
          type="button"
          aria-label="Clear the search"
          onClick={() => {
            onChange({ target: { value: '' } });
            input.current.focus();
          }}
          className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-maroon-deep hover:bg-turmeric"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      )}
    </div>
  );
}
