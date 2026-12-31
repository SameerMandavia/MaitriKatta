import { addressLine } from '../../lib/address.js';

/** Lets the customer pick a saved address, or type another one. `chosen` is an id, or null for another one. */
export default function AddressChoice({ addresses, chosen, onChange }) {
  const option = (id, title, text) => (
    <label key={id} className="flex cursor-pointer items-start gap-3 rounded-3xl border-3 border-maroon-deep/20 px-5 py-4 leading-snug hover:bg-turmeric-soft/50 has-checked:border-maroon has-checked:bg-turmeric-soft has-focus-visible:outline-3">
      <input type="radio" name="savedAddress" checked={chosen === id} onChange={() => onChange(id)} className="mt-0.5 shrink-0 outline-none!" />
      <span className="min-w-0 break-words">
        <strong className="block font-display text-xl">{title}</strong>
        {text}
      </span>
    </label>
  );
  return (
    <div role="radiogroup" aria-label="Address" className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
      {addresses.map(({ id, label, address }) => option(id, label ?? address.line1, addressLine(address)))}
      {option(null, 'Another address', 'Type it in')}
    </div>
  );
}
