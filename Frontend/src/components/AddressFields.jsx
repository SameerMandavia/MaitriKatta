import Field from './Field.jsx';

/** The fields of an address, for a grid of two columns. `field` comes from useForm. */
export default function AddressFields({ field }) {
  return (
    <>
      <Field label="Flat, house or building" autoComplete="address-line1" maxLength={200} {...field('line1')} />
      <Field label="Street and area" autoComplete="address-line2" maxLength={160} {...field('line2')} />
      <Field label="City" autoComplete="address-level2" maxLength={80} {...field('city')} />
      <Field label="Pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...field('pincode')} />
      <div className="sm:col-span-2">
        <Field label="Landmark (optional)" maxLength={100} {...field('landmark')} />
      </div>
    </>
  );
}
