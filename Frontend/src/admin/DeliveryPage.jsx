import Field from '../components/Field.jsx';
import { formatPaise } from '../lib/format.js';
import { paise } from '../lib/money.js';
import { Body } from './Band.jsx';
import { SaveBar, SettingsBand, SettingsPage } from './SettingsFrame.jsx';
import { useSettingsForm } from './useSettingsForm.js';

const YELLOW = { bg: '#f7b51d', ink: '#48111b' };
const MOST_PLATES = 7;
const FIELDS = {
  freeDeliveryRadiusKm: 'number',
  deliveryFeePerKmPaise: 'rupees',
  maxDeliveryRadiusKm: 'number',
  minOrderValuePaise: 'rupees',
  maxQuantityPerItem: 'number',
  estimatedDeliveryMinutes: 'number',
  gstRatePercent: 'number',
};

/** What delivery costs up to each distance: a step for each kilometre that is charged. */
export function deliverySteps(free, perKm, max) {
  if (!(free >= 0) || !(perKm >= 0) || !(max >= free) || max > 50) return [];
  const steps = free > 0 ? [{ km: free, fee: 0 }] : [];
  for (let n = 1; free + n - 1 < max; n += 1) steps.push({ km: Math.min(free + n, max), fee: n * perKm });
  return steps.length > MOST_PLATES ? [...steps.slice(0, MOST_PLATES - 1), steps.at(-1)] : steps;
}

function DeliveryForm({ settings }) {
  const { values, formRef, field, submit, bar } = useSettingsForm(settings, FIELDS);
  const number = (name) => (values[name].trim() ? Number(values[name]) : NaN);
  const steps = deliverySteps(number('freeDeliveryRadiusKm'), paise(values.deliveryFeePerKmPaise), number('maxDeliveryRadiusKm'));
  const box = (name, label, hint, mode = 'decimal') => <Field label={label} hint={hint} inputMode={mode} autoComplete="off" maxLength={9} {...field(name)} />;
  return (
    <>
      <SettingsBand title="Delivery and orders" theme={YELLOW}>
        {steps.length > 0 && (
          <>
            <p id="steps" className="mt-6 text-xl">What a customer pays for delivery:</p>
            <ol aria-labelledby="steps" className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
              {steps.map(({ km, fee }) => (
                <li key={km} className="text-center font-semibold">
                  <span key={fee} className="plate bump mb-1 grid size-24 place-items-center bg-white font-display text-2xl font-extrabold">{fee ? formatPaise(fee) : 'Free'}</span>
                  up to {Number(km.toFixed(2))} km
                </li>
              ))}
            </ol>
          </>
        )}
      </SettingsBand>
      <Body>
        <form ref={formRef} noValidate onSubmit={submit} className="max-w-5xl">
          <h2 className="mb-4 text-4xl leading-none font-extrabold">Delivery</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {box('freeDeliveryRadiusKm', 'Free delivery within (km)', 'In a straight line from the restaurant.')}
            {box('deliveryFeePerKmPaise', 'Each started km after that (₹)')}
            {box('maxDeliveryRadiusKm', 'Farthest delivery (km)', 'Orders from farther away are refused.')}
            {box('estimatedDeliveryMinutes', 'Usual delivery time (minutes)', 'Customers see this as an estimate.', 'numeric')}
          </div>
          <h2 className="mt-12 mb-4 text-4xl leading-none font-extrabold">Orders</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {box('minOrderValuePaise', 'Smallest order (₹)', 'Food only, before any discount.')}
            {box('maxQuantityPerItem', 'Most portions of one dish', 'In one order.', 'numeric')}
            {box('gstRatePercent', 'GST on food (%)', '0 if your prices include it, or you do not charge it.')}
          </div>
          <SaveBar {...bar} />
        </form>
      </Body>
    </>
  );
}

export default function DeliveryPage() {
  return <SettingsPage title="Delivery and orders" form={DeliveryForm} />;
}
