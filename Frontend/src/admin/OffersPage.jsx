import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatDay, formatPaise } from '../lib/format.js';
import { loadAll } from '../lib/menu.js';
import { paginate } from '../lib/paginate.js';
import Badge from './Badge.jsx';
import { CARD } from './buttons.js';
import { amountOf, CODE_STATES, codeRules, codeState, OFFER_STATES, offerState } from './offers.js';
import Pages from '../components/Pages.jsx';
import { Loading, Message } from './parts.jsx';
import Switch from './Switch.jsx';
import Top from './Top.jsx';

const never = () => false;
const ORDER = Object.keys(OFFER_STATES);
const SIZE = 8;

function headline(offers) {
  if (!offers) return 'Offers';
  const running = offers.filter((offer) => offerState(offer) === 'ON').length;
  return running ? `${running} ${running === 1 ? 'offer is' : 'offers are'} running` : 'No offer is running';
}

/** One offer or code: what it gives, its name, how it stands, and a switch. `save` gets the new value of `active`. */
function Row({ big, name, to, text, state, active, save, refresh }) {
  const { busy, failure, run } = useRequest();
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-3.5 md:grid-cols-[9rem_minmax(0,1fr)_10rem_auto]">
      <p className="font-display text-2xl leading-none font-extrabold break-words text-orange max-md:col-span-2">{big}</p>
      <div className="min-w-0">
        <h3 className="text-xl leading-tight font-bold break-words"><Link to={to} aria-label={`Edit: ${name}`} className="inline-block py-1 underline-offset-4 hover:underline">{name}</Link></h3>
        <p className="leading-snug text-ink-soft">{text}</p>
      </div>
      <div className="max-md:col-start-1"><Badge theme={state.theme} quiet={state.quiet}>{state.label}</Badge></div>
      <div className="max-md:col-start-2 max-md:row-start-2"><Switch on={active} busy={busy} onChange={(next) => run(async () => { await save(next); await refresh(); })} aria-label={`Switched on: ${name}`} /></div>
      {failure && <p role="alert" className="col-span-full font-semibold text-chilli">{failure}</p>}
    </li>
  );
}

function List({ id, title, text, add, live, sorted, empty, noun, children }) {
  const [page, setPage] = useState(0);
  const shown = paginate(sorted, page, SIZE);
  return (
    <section aria-labelledby={id} className={`${CARD} mb-5 p-5 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="max-w-2xl">
          <h2 id={id} className="text-2xl leading-tight font-extrabold">{title}</h2>
          <p className="leading-snug text-ink-soft">{text}</p>
        </div>
        {add}
      </div>
      {live.loading && <div className="mt-4"><Loading /></div>}
      {live.data && sorted.length === 0 && <p className="mt-4">{empty}</p>}
      <ul className="mt-3 divide-y divide-coal/12">{shown.items.map(children)}</ul>
      <Pages data={shown} noun={noun} onChange={setPage} />
    </section>
  );
}

export default function OffersPage() {
  const message = useLocation().state?.message;
  const offers = useLive('/api/admin/offers', never, loadAll);
  const codes = useLive('/api/admin/promo-codes', never, loadAll);
  const sorted = (offers.data ?? []).toSorted((a, b) => ORDER.indexOf(offerState(a)) - ORDER.indexOf(offerState(b)));
  const sortedCodes = (codes.data ?? []).toSorted((a, b) => (codeState(b) === 'ON') - (codeState(a) === 'ON'));
  const problem = offers.error ?? codes.error;

  return (
    <>
      <PageMeta title="Offers and promo codes" description="Offers and promo codes." />
      <Top title={headline(offers.data)}>
        <Message>{message}</Message>
        {problem && <div className="mb-6"><ErrorNotice message={problem.message} onRetry={() => { offers.refresh(); codes.refresh(); }} /></div>}
        <List
          id="offers"
          title="Offers"
          noun="offer"
          text="Adverts on the homepage. They do not change any price: to take money off, make a promo code and name it in the offer."
          empty="No offers yet. The homepage leaves this part out until there is one."
          add={<Link to="/admin/offers/new" className={buttonClass()}><Plus aria-hidden="true" /> Add an offer</Link>}
          live={offers}
          sorted={sorted}
        >
          {(offer) => {
            const { id, imageUrl, ...request } = offer;
            return (
              <Row
                key={id}
                big={offer.discountText ?? (offer.pricePaise ? formatPaise(offer.pricePaise) : '')}
                name={offer.title}
                to={`/admin/offers/${id}`}
                text={`${formatDay(offer.startsAt)} to ${formatDay(offer.endsAt)}`}
                state={OFFER_STATES[offerState(offer)]}
                active={offer.active}
                save={(active) => api.put(`/api/admin/offers/${id}`, { ...request, active })}
                refresh={offers.refresh}
              />
            );
          }}
        </List>
        <List
          id="codes"
          title="Promo codes"
          noun="promo code"
          text="Customers type these in their cart. A code takes money off the food, never off the delivery."
          empty="No promo codes yet."
          add={<Link to="/admin/offers/codes/new" className={buttonClass('outline')}><Plus aria-hidden="true" /> Add a promo code</Link>}
          live={codes}
          sorted={sortedCodes}
        >
          {(promo) => (
            <Row
              key={promo.id}
              big={`${amountOf(promo)} off`}
              name={promo.code}
              to={`/admin/offers/codes/${promo.id}`}
              text={codeRules(promo).join('. ')}
              state={CODE_STATES[codeState(promo)]}
              active={promo.active}
              save={(active) => api.patch(`/api/admin/promo-codes/${promo.id}/active`, { active })}
              refresh={codes.refresh}
            />
          )}
        </List>
      </Top>
    </>
  );
}
