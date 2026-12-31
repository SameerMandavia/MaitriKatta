import { Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OfferTile from '../components/OfferTile.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { dishTheme } from '../lib/dishThemes.js';
import { formatDate } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { LINK } from './buttons.js';
import { GREY } from '../lib/colours.js';
import { codeState, OFFER_STATES, offerState } from './offers.js';
import { Loading, Message, Title } from './parts.jsx';
import PromoTicket from './PromoTicket.jsx';

const ORDER = Object.keys(OFFER_STATES);
const HEADING = 'text-4xl leading-none font-extrabold';

/** Edit, and switch on or off. `save` gets the new value of `active`. */
function Actions({ name, to, active, save, refresh }) {
  const { busy, failure, run } = useRequest();
  return (
    <>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <Link to={to} aria-label={`Edit: ${name}`} className={LINK}>Edit</Link>
        <button
          type="button"
          aria-label={`${active ? 'Switch off' : 'Switch on'}: ${name}`}
          aria-disabled={busy}
          onClick={() => run(async () => { await save(!active); await refresh(); })}
          className={LINK}
        >
          {active ? 'Switch off' : 'Switch on'}
        </button>
      </div>
      {failure && <p role="alert" className="rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{failure}</p>}
    </>
  );
}

function headline(offers) {
  if (!offers) return ['Offers', 'SOON'];
  const running = offers.filter((offer) => offerState(offer) === 'ON').length;
  if (!running) return ['No offer is running', 'SOON'];
  return [`${running} ${running === 1 ? 'offer is' : 'offers are'} running`, 'ON'];
}

export default function OffersPage() {
  const message = useLocation().state?.message;
  const offers = useLive('/api/admin/offers?size=100');
  const codes = useLive('/api/admin/promo-codes?size=100');
  const [title, mood] = headline(offers.data?.items);
  const sorted = [...(offers.data?.items ?? [])].sort((a, b) => ORDER.indexOf(offerState(a)) - ORDER.indexOf(offerState(b)));
  const sortedCodes = [...(codes.data?.items ?? [])].sort((a, b) => (codeState(b) === 'ON') - (codeState(a) === 'ON'));
  const problem = offers.error ?? codes.error;

  return (
    <>
      <PageMeta title="Offers and promo codes" description="Offers and promo codes." />
      <Band theme={OFFER_STATES[mood].theme}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <Title>{title}</Title>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to="/admin/offers/new" variant="light"><Plus aria-hidden="true" /> Add an offer</ButtonLink>
            <ButtonLink to="/admin/offers/codes/new" variant="light"><Plus aria-hidden="true" /> Add a promo code</ButtonLink>
          </div>
        </div>
      </Band>
      <Body>
        <Message>{message}</Message>
        {problem && <div className="mb-6"><ErrorNotice message={problem.message} onRetry={() => { offers.refresh(); codes.refresh(); }} /></div>}
        <section aria-labelledby="offers" className="mb-14">
          <h2 id="offers" className={HEADING}>Offers</h2>
          <p className="mt-2 mb-6 max-w-2xl">Adverts on the homepage. They do not change any price: to take money off, make a promo code and name it in the offer.</p>
          {offers.loading && <Loading />}
          {offers.data && sorted.length === 0 && <p className="text-xl">No offers yet. The homepage leaves this part out until there is one.</p>}
          <ul className="flex flex-wrap gap-5">
            {sorted.map((offer, i) => {
              const state = offerState(offer);
              const { id, imageUrl, ...request } = offer;
              return (
                <OfferTile key={id} offer={offer} theme={['ON', 'SOON'].includes(state) ? dishTheme(i + 2) : GREY}>
                  <div className="border-t-3 border-dashed border-current/50 pt-3">
                    <p className="font-display font-bold">{OFFER_STATES[state].label}{state === 'SOON' && `, on ${formatDate(offer.startsAt)}`}</p>
                    <Actions name={offer.title} to={`/admin/offers/${id}`} active={offer.active} refresh={offers.refresh} save={(active) => api.put(`/api/admin/offers/${id}`, { ...request, active })} />
                  </div>
                </OfferTile>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="codes">
          <h2 id="codes" className={HEADING}>Promo codes</h2>
          <p className="mt-2 mb-6 max-w-2xl">Customers type these in their cart. A code takes money off the food, never off the delivery.</p>
          {codes.loading && <Loading />}
          {codes.data && sortedCodes.length === 0 && <p className="text-xl">No promo codes yet.</p>}
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sortedCodes.map((promo) => (
              <PromoTicket key={promo.id} promo={promo}>
                <Actions name={promo.code} to={`/admin/offers/codes/${promo.id}`} active={promo.active} refresh={codes.refresh} save={(active) => api.patch(`/api/admin/promo-codes/${promo.id}/active`, { active })} />
              </PromoTicket>
            ))}
          </ul>
        </section>
      </Body>
    </>
  );
}
