import { TicketPercent } from 'lucide-react';
import { useState } from 'react';
import { buttonClass } from '../ButtonLink.jsx';

export default function PromoCode({ applied, problem, loading, onApply }) {
  const [code, setCode] = useState(applied);
  const apply = () => onApply(code.trim().toUpperCase());
  return (
    <div className="mt-5">
      <label htmlFor="promo" className="mb-1 flex items-center gap-2 font-display font-bold"><TicketPercent aria-hidden="true" className="size-5 shrink-0" /> Promo code</label>
      <div className="flex gap-2">
        <input
          id="promo"
          value={code}
          maxLength={40}
          autoComplete="off"
          aria-describedby="promo-result"
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault(); // would submit the order form
              apply();
            }
          }}
          className="min-h-12 w-full min-w-0 rounded-full bg-white px-5 text-ink uppercase"
        />
        {applied ? (
          <button type="button" onClick={() => { setCode(''); onApply(''); }} className={`${buttonClass('outline')} cursor-pointer`}>Remove</button>
        ) : (
          <button type="button" disabled={!code.trim()} onClick={apply} className={`${buttonClass('outline')} cursor-pointer disabled:cursor-not-allowed disabled:opacity-60`}>Apply</button>
        )}
      </div>
      <p id="promo-result" role="status" className="mt-1 font-semibold">
        {applied && !loading && (problem ?? `${applied} applied.`)}
      </p>
    </div>
  );
}
