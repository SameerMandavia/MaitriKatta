import { Save } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ConsentBox from '../components/ConsentBox.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { api } from '../lib/api.js';
import { YELLOW } from '../lib/colours.js';
import { endOfDay, isDay } from '../lib/indiaDays.js';
import { paise, rupees } from '../lib/money.js';
import { Band, Body } from './Band.jsx';
import { SAVE } from './buttons.js';
import { CODE_STATES, codeState, dayOf } from './offers.js';
import OneThing from './OneThing.jsx';
import { BackLink, Failure, Title } from './parts.jsx';
import PromoTicket from './PromoTicket.jsx';

const URL = '/api/admin/promo-codes';

const percent = (text) => (/^\d{1,3}(\.\d{1,2})?$/.test(text.trim()) && Number(text) <= 100 ? Number(text) : NaN);
const wholeNumber = (text) => (/^\d{1,9}$/.test(text.trim()) ? Number(text) : NaN);

function validate({ code, discountType, amount, minOrder, usageLimit, lastDay }) {
  const errors = {};
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(code.trim())) errors.code = 'Use 3 to 40 letters, digits, hyphens or underscores.';
  if (discountType === 'PERCENT' && !(percent(amount) > 0)) errors.amount = 'Enter a percentage up to 100.';
  if (discountType === 'FLAT' && !(paise(amount) > 0)) errors.amount = 'Enter an amount in rupees, such as 50.';
  if (minOrder.trim() && Number.isNaN(paise(minOrder))) errors.minOrder = 'Enter an amount in rupees, or leave it empty.';
  if (usageLimit.trim() && !(wholeNumber(usageLimit) > 0)) errors.usageLimit = 'Enter 1 or more, or leave it empty.';
  if (lastDay && !isDay(lastDay)) errors.lastDay = 'Check the year of this date.';
  return errors;
}

/** The server's field names, as the form calls them. */
const toFormErrors = ({ percentOff, flatOffPaise, minOrderPaise, expiresAt, ...same } = {}) => ({
  ...same, amount: percentOff ?? flatOffPaise, minOrder: minOrderPaise, lastDay: expiresAt,
});

function PromoEditor({ promo: loaded }) {
  const navigate = useNavigate();
  const [promo, setPromo] = useState(loaded);
  const [saved, setSaved] = useState(false);
  const { values, formRef, showErrors, field, checkbox, dirty, markSaved } = useForm({
    code: promo?.code ?? '',
    discountType: promo?.discountType ?? 'PERCENT',
    amount: !promo ? '' : promo.discountType === 'PERCENT' ? String(Number(promo.percentOff)) : rupees(promo.flatOffPaise),
    minOrder: promo?.minOrderPaise ? rupees(promo.minOrderPaise) : '',
    usageLimit: String(promo?.usageLimit ?? ''),
    lastDay: dayOf(promo?.expiresAt),
    active: promo?.active ?? true,
  });
  const { busy, failure, run } = useRequest((errors) => showErrors(toFormErrors(errors)));
  const leave = useUnsaved(dirty);

  const isPercent = values.discountType === 'PERCENT';
  const body = {
    code: values.code.trim().toUpperCase(),
    discountType: values.discountType,
    percentOff: isPercent ? percent(values.amount) || 0 : null,
    flatOffPaise: isPercent ? null : paise(values.amount) || 0,
    minOrderPaise: paise(values.minOrder) || 0,
    usageLimit: wholeNumber(values.usageLimit) || null,
    expiresAt: isDay(values.lastDay) ? endOfDay(values.lastDay) : null,
    active: values.active,
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaved(false);
    if (!showErrors(validate(values))) return;
    await run(async () => {
      if (promo) {
        setPromo(await api.put(`${URL}/${promo.id}`, body));
        markSaved();
        setSaved(true);
      } else {
        const { code } = await api.post(URL, body);
        leave();
        navigate('/admin/offers', { state: { message: `The promo code ${code} was added.` } });
      }
    });
  };

  return (
    <>
      <PageMeta title={promo?.code ?? 'New promo code'} description="One promo code." />
      <Band theme={promo ? CODE_STATES[codeState(promo)].theme : YELLOW}>
        <BackLink to="/admin/offers">Back to the offers</BackLink>
        <Title>{promo?.code ?? 'New promo code'}</Title>
        {promo && <p className="mt-3 text-xl">{CODE_STATES[codeState(promo)].label}</p>}
      </Band>
      <Body>
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
          <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Code"
                hint={promo ? 'A code cannot be renamed, because past orders carry it.' : 'What customers type, such as DIWALI20. It cannot be changed later.'}
                readOnly={Boolean(promo)}
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={40}
                {...field('code')}
              />
            </div>
            <Field label="Takes off" as={Dropdown} options={[['PERCENT', 'A percentage'], ['FLAT', 'A fixed amount']]} {...field('discountType')} />
            <Field label={isPercent ? 'Percentage' : 'Amount in ₹'} inputMode="decimal" autoComplete="off" maxLength={9} {...field('amount')} />
            <Field label="Smallest order in ₹" hint="Food only, without delivery. Empty for any order." inputMode="decimal" autoComplete="off" maxLength={9} {...field('minOrder')} />
            <Field label="How often it can be used" hint="By all customers together. Empty for no limit." inputMode="numeric" autoComplete="off" maxLength={9} {...field('usageLimit')} />
            <Field label="Last day" hint="Empty if it never ends." type="date" {...field('lastDay')} />
            <div className="sm:col-span-2"><ConsentBox {...checkbox('active')}>Customers can use it</ConsentBox></div>
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <button type="submit" aria-disabled={busy} className={SAVE}><Save aria-hidden="true" className="size-5 shrink-0" /> {busy ? 'Saving…' : promo ? 'Save promo code' : 'Add promo code'}</button>
              <p role="status" className="font-semibold">{saved && 'Saved.'}</p>
              <Failure>{failure}</Failure>
            </div>
          </form>
          <section aria-labelledby="preview" className="grid gap-4">
            <h2 id="preview" className="text-3xl leading-none font-extrabold">How it works</h2>
            <PromoTicket as="div" promo={{ ...body, code: body.code || 'CODE', usedCount: promo?.usedCount ?? 0 }} />
          </section>
        </div>
      </Body>
    </>
  );
}

export default function PromoCodePage() {
  const { codeId } = useParams();
  return (
    <OneThing key={codeId} path={codeId && `${URL}/${encodeURIComponent(codeId)}`} back="/admin/offers" backLabel="Back to the offers">
      {(promo) => <PromoEditor promo={promo} />}
    </OneThing>
  );
}
