const FIELDS = ['line1', 'line2', 'landmark', 'city', 'pincode'];

export const EMPTY_ADDRESS = Object.fromEntries(FIELDS.map((name) => [name, '']));

/** Only the address out of a form or a saved address, trimmed and always in the same order. */
export const addressOf = (values) => Object.fromEntries(FIELDS.map((name) => [name, (values[name] ?? '').trim()]));

export const sameAddress = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Such as "Flat 1, Some Road, Near Temple, Pune 411001". */
export const addressLine = ({ line1, line2, landmark, city, pincode }) =>
  [line1, line2, landmark && `Near ${landmark}`, `${city} ${pincode}`].filter(Boolean).join(', ');

export function validateAddress({ line1, line2, city, pincode }) {
  const errors = {};
  if (!line1) errors.line1 = 'Enter your flat, house or building.';
  if (!line2) errors.line2 = 'Enter your street and area.';
  if (!city) errors.city = 'Enter your city.';
  if (!/^[1-9]\d{5}$/.test(pincode)) errors.pincode = 'Enter a 6-digit pincode.';
  return errors;
}

/** The server names address fields "address.city"; the forms call them "city". */
export const toFormErrors = (fieldErrors = {}) =>
  Object.fromEntries(Object.entries(fieldErrors).map(([name, message]) => [name.replace('address.', ''), message]));
