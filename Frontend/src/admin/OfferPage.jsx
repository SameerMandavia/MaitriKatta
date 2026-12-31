import { Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import ConsentBox from '../components/ConsentBox.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import OfferTile from '../components/OfferTile.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useForm } from '../hooks/useForm.js';
import { usePhoto } from '../hooks/usePhoto.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { api } from '../lib/api.js';
import { PINK } from '../lib/colours.js';
import { endOfDay, indiaDay, isDay, startOfDay } from '../lib/indiaDays.js';
import { paise, rupees } from '../lib/money.js';
import { Band, Body } from './Band.jsx';
import { LINK, SAVE } from './buttons.js';
import { dayOf, OFFER_STATES, offerState } from './offers.js';
import OneThing from './OneThing.jsx';
import { BackLink, DeleteBox, Failure, PhotoButton, Title } from './parts.jsx';

const URL = '/api/admin/offers';

function validate({ title, big, discountText, price, from, to }) {
  const errors = {};
  if (!title.trim()) errors.title = 'Enter a title.';
  if (big === 'text' && !discountText.trim()) errors.discountText = 'Enter a few words, such as 20% off.';
  if (big === 'price' && !(paise(price) > 0)) errors.price = 'Enter a price in rupees, such as 199.';
  if (!isDay(from)) errors.from = 'Choose the first day.';
  if (!isDay(to)) errors.to = 'Choose the last day.';
  else if (to < from) errors.to = 'The last day cannot be before the first.';
  return errors;
}

/** The server's field names, as the form calls them. */
const toFormErrors = ({ pricePaise, startsAt, endsAt, ...same } = {}) => ({ ...same, price: pricePaise, from: startsAt, to: endsAt });

function OfferEditor({ offer: loaded }) {
  const navigate = useNavigate();
  const photo = usePhoto(useLocation().state?.photoProblem);
  const [offer, setOffer] = useState(loaded);
  const [saved, setSaved] = useState(false);
  const { values, formRef, showErrors, field, checkbox, dirty, markSaved } = useForm({
    title: offer?.title ?? '',
    description: offer?.description ?? '',
    big: offer?.pricePaise ? 'price' : !offer || offer.discountText ? 'text' : 'none',
    discountText: offer?.discountText ?? '',
    price: offer?.pricePaise ? rupees(offer.pricePaise) : '',
    from: offer ? dayOf(offer.startsAt) : indiaDay(),
    to: dayOf(offer?.endsAt),
    active: offer?.active ?? true,
  });
  const { busy, failure, run } = useRequest((errors) => showErrors(toFormErrors(errors)));
  const removing = useRequest();
  const leave = useUnsaved(dirty || Boolean(photo.url));

  const body = {
    title: values.title,
    description: values.description,
    discountText: values.big === 'text' ? values.discountText : null,
    pricePaise: values.big === 'price' ? paise(values.price) || null : null,
    startsAt: isDay(values.from) ? startOfDay(values.from) : null,
    endsAt: isDay(values.to) ? endOfDay(values.to) : null,
    active: values.active,
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaved(false);
    if (!showErrors(validate(values))) return;
    await run(async () => {
      if (offer) {
        setOffer(await api.put(`${URL}/${offer.id}`, body));
        markSaved();
        setSaved(!(await photo.upload(`${URL}/${offer.id}/image`, setOffer)));
        return;
      }
      const created = await api.post(URL, body);
      const problem = await photo.upload(`${URL}/${created.id}/image`);
      // The offer exists now. Staying here would create it a second time
      leave();
      if (problem) navigate(`/admin/offers/${created.id}`, { replace: true, state: { photoProblem: problem } });
      else navigate('/admin/offers', { state: { message: `“${created.title}” was added.` } });
    });
  };

  const imageUrl = photo.url ?? offer?.imageUrl;
  return (
    <>
      <PageMeta title={offer?.title ?? 'New offer'} description="One offer." />
      <Band theme={OFFER_STATES[offer ? offerState(offer) : 'SOON'].theme}>
        <BackLink to="/admin/offers">Back to the offers</BackLink>
        <Title>{offer ? 'Edit offer' : 'New offer'}</Title>
        {offer && <p className="mt-3 text-xl">{OFFER_STATES[offerState(offer)].label}</p>}
      </Band>
      <Body>
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Title" maxLength={120} {...field('title')} /></div>
              <Field label="Shown large" as={Dropdown} options={[['text', 'A few words'], ['price', 'A price'], ['none', 'Nothing']]} {...field('big')} />
              {values.big === 'text' && <Field label="The words" hint="Such as 20% off." maxLength={24} {...field('discountText')} />}
              {values.big === 'price' && <Field label="Price in ₹" inputMode="decimal" autoComplete="off" maxLength={9} {...field('price')} />}
              <div className="sm:col-span-2">
                <Field label="Description" hint="An offer does not change any price. If customers need a promo code, name it here." as="textarea" rows={3} maxLength={500} {...field('description')} />
              </div>
              <Field label="First day" type="date" clearable={false} {...field('from')} />
              <Field label="Last day" type="date" clearable={false} min={values.from} {...field('to')} />
              <div className="sm:col-span-2"><ConsentBox {...checkbox('active')}>Show it on the homepage on these days</ConsentBox></div>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <button type="submit" aria-disabled={busy} className={SAVE}><Save aria-hidden="true" className="size-5 shrink-0" /> {busy ? 'Saving…' : offer ? 'Save offer' : 'Add offer'}</button>
                <p role="status" className="font-semibold">{saved && 'Saved.'}</p>
                <Failure>{failure}</Failure>
              </div>
            </form>
            {offer && (
              <DeleteBox
                title="Delete this offer"
                note="To take it off the homepage for a while, untick the box above instead."
                name={offer.title}
                onDelete={async () => {
                  await api.delete(`${URL}/${offer.id}`);
                  leave();
                  navigate('/admin/offers', { state: { message: `“${offer.title}” was deleted.` } });
                }}
              />
            )}
          </div>
          <section aria-labelledby="preview" className="grid gap-4">
            <h2 id="preview" className="text-3xl leading-none font-extrabold">How visitors see it</h2>
            <OfferTile as="div" theme={PINK} offer={{ ...body, title: values.title.trim() || 'Title', imageUrl }} />
            <div className="flex flex-wrap items-center gap-4 [&>label]:bg-turmeric-soft">
              <PhotoButton hasPhoto={imageUrl} onChange={(event) => { setSaved(false); photo.choose(event); }} />
              {photo.url && <p className="font-semibold">Photo not saved yet</p>}
              {offer?.imageUrl && !photo.url && (
                <button type="button" aria-disabled={removing.busy} onClick={() => removing.run(async () => setOffer(await api.delete(`${URL}/${offer.id}/image`)))} className={LINK}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Remove photo</button>
              )}
            </div>
            <Failure>{photo.error ?? removing.failure}</Failure>
          </section>
        </div>
      </Body>
    </>
  );
}

export default function OfferPage() {
  const { offerId } = useParams();
  return (
    <OneThing key={offerId} path={offerId && `${URL}/${encodeURIComponent(offerId)}`} back="/admin/offers" backLabel="Back to the offers">
      {(offer) => <OfferEditor offer={offer} />}
    </OneThing>
  );
}
