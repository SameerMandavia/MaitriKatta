import { useState } from 'react';
import AddressFields from '../components/AddressFields.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import Field from '../components/Field.jsx';
import PhoneInput from '../components/PhoneInput.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatDistance, formatPaise } from '../lib/format.js';
import { isIndianMobile, PHONE_ERROR } from '../lib/validation.js';
import FormDialog from './FormDialog.jsx';
import NewTotal from './NewTotal.jsx';

/** Corrects who gets the order and where. Only an address somewhere else can change the delivery fee. */
export default function ChangeDelivery({ order, version, url, onSaved, onClose }) {
  const [openedWith] = useState(version);
  const collected = order.codPaymentStatus === 'COLLECTED';
  const { values, formRef, showErrors, field, checkbox } = useForm({
    name: order.customerName, phone: order.customerPhone.replace(/^\+91/, ''), address: order.deliveryAddress,
    elsewhere: false, line1: '', line2: '', city: '', pincode: '', landmark: '',
  });
  const { busy, failure, run } = useRequest((errors = {}) => showErrors(Object.fromEntries(Object.entries(errors).map(([name, text]) => [name.replace('place.', ''), text]))));
  const [checked, setChecked] = useState({ for: null });

  const { elsewhere, line1, line2, city, pincode, landmark } = values;
  const place = { line1, line2, city, pincode, landmark };
  const key = JSON.stringify(place);
  const prices = elsewhere && checked.for === key ? checked.prices : null;

  const submit = async (event) => {
    event.preventDefault();
    const needed = elsewhere
      ? { line1: 'Enter the flat, house or building.', line2: 'Enter the street and area.', city: 'Enter the city.', pincode: 'Enter a 6-digit pincode.' }
      : { address: 'Enter the address.' };
    const errors = {
      ...(!values.name.trim() && { name: 'Enter the name.' }),
      ...(!isIndianMobile(values.phone) && { phone: PHONE_ERROR }),
      ...Object.fromEntries(Object.entries(needed).filter(([name]) => !values[name].trim())),
      ...(elsewhere && !/^[1-9]\d{5}$/.test(pincode.trim()) && { pincode: needed.pincode }),
    };
    if (!showErrors(errors)) return;
    if (elsewhere && !prices) {
      await run(async () => setChecked({ for: key, prices: await api.post(`${url}/delivery/preview`, { place }) }));
      return;
    }
    const where = elsewhere ? { place, expectedTotalPaise: prices.totalPaise } : { address: values.address };
    if (await run(() => api.put(`${url}/delivery`, { name: values.name, phone: values.phone, ...where, version: openedWith }))) onSaved();
  };

  return (
    <FormDialog
      title="Change delivery details"
      text="For this order only. The customer’s saved address stays the same."
      yes={elsewhere && !prices ? 'Check the new place' : 'Save details'}
      busy={busy}
      failure={failure}
      formRef={formRef}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" autoComplete="off" maxLength={100} {...field('name')} />
      <Field label="Mobile number" as={PhoneInput} autoComplete="off" maxLength={20} {...field('phone')} />
      {elsewhere ? <div className="grid gap-4 sm:grid-cols-2"><AddressFields field={field} /></div> : <Field label="Address" as="textarea" rows={2} maxLength={600} {...field('address')} />}
      {!collected && <ConsentBox {...checkbox('elsewhere')}>It is a different place. The distance and the delivery fee are worked out again.</ConsentBox>}
      {prices && (
        <NewTotal was={order.totalPaise} now={prices.totalPaise}>
          <p>{formatDistance(prices.distanceKm)} away. Delivery: {prices.deliveryFeePaise ? formatPaise(prices.deliveryFeePaise) : 'free'}.</p>
        </NewTotal>
      )}
    </FormDialog>
  );
}
