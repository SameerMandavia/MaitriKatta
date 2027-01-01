import { useState } from 'react';
import Field from '../components/Field.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/format.js';
import { paise, rupees } from '../lib/money.js';
import { OUTLINE } from './buttons.js';
import FormDialog from './FormDialog.jsx';
import NewTotal from './NewTotal.jsx';

const AMOUNTS = [5000, 10000, 20000];

/** For late or cold food. The amount replaces what was given before. */
export default function MoneyOff({ order, version, url, onSaved, onClose }) {
  const [openedWith] = useState(version);
  const given = order.moneyOffPaise ?? 0;
  const before = order.totalPaise + given;
  const choices = [
    ...AMOUNTS.filter((amount) => amount <= before).map((amount) => [amount, formatPaise(amount)]),
    ...(order.deliveryFeePaise > 0 ? [[order.deliveryFeePaise, 'Free delivery']] : []),
  ];
  const [choice, setChoice] = useState(() => (given ? Math.max(choices.findIndex(([amount]) => amount === given), -1) : null)); // -1 is another amount
  const { values, formRef, showErrors, field } = useForm({ amountPaise: given ? rupees(given) : '', reason: order.moneyOffReason ?? '' });
  const { busy, failure, run } = useRequest(showErrors);
  const amount = choice === null ? 0 : choice === -1 ? paise(values.amountPaise) : choices[choice][0];
  const fits = amount > 0 && amount <= before;

  const save = (amountPaise, reason) => run(() => api.put(`${url}/money-off`, { amountPaise, reason, version: openedWith })).then((worked) => worked && onSaved());
  const submit = (event) => {
    event.preventDefault();
    if (choice === null) return;
    const errors = {
      ...(!fits && { amountPaise: amount > before ? `The customer pays ${formatPaise(before)}, so you cannot take off more.` : 'Enter an amount in rupees, such as 75.' }),
      ...(!values.reason.trim() && { reason: 'Say why the customer gets money off.' }),
    };
    if (showErrors(errors)) save(amount, values.reason);
  };

  const pill = (index, label) => (
    <button key={label} type="button" aria-pressed={choice === index} onClick={() => setChoice(index)} className="min-h-11 cursor-pointer rounded-full border-2 border-coal/25 px-4 font-display text-button font-bold hover:bg-peach aria-pressed:border-(--button) aria-pressed:bg-(--button) aria-pressed:text-(--button-ink)">{label}</button>
  );
  return (
    <FormDialog
      title="Give money off"
      text="The customer pays less cash at the door."
      yes={fits ? `Take ${formatPaise(amount)} off` : 'Take money off'}
      busy={busy || choice === null}
      failure={failure}
      formRef={formRef}
      onSubmit={submit}
      onClose={onClose}
    >
      <div role="group" aria-label="How much?">
        <p aria-hidden="true" className="mb-1 font-display font-bold">How much?</p>
        <div className="flex flex-wrap gap-2">
          {choices.map(([, label], index) => pill(index, label))}
          {pill(-1, 'Other')}
        </div>
      </div>
      {choice === -1 && <Field label="Amount (₹)" inputMode="decimal" autoFocus autoComplete="off" maxLength={9} {...field('amountPaise')} />}
      <Field label="Why? (the customer will see this)" autoComplete="off" maxLength={300} {...field('reason')} />
      <NewTotal was={order.totalPaise} now={fits ? before - amount : order.totalPaise} />
      {given > 0 && <button type="button" aria-disabled={busy} onClick={() => save(0, null)} className={OUTLINE}>Take back the {formatPaise(given)}</button>}
    </FormDialog>
  );
}
