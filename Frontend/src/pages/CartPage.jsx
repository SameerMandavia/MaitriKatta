import { Plus, ShoppingBag, Trash2, UtensilsCrossed } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OpenStatus from '../components/OpenStatus.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import VegMark from '../components/VegMark.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatPaise } from '../lib/format.js';
import { loadMenu, photoOf } from '../lib/menu.js';

function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center text-maroon-deep">
      <div aria-hidden="true" className="plate mb-8 grid w-56 max-w-full place-items-center bg-turmeric-soft">
        <div className="size-32 rounded-full border-4 border-white" />
      </div>
      <h2 className="text-4xl leading-none font-extrabold">Nothing on your plate yet</h2>
      <p className="mt-3 mb-6 text-xl">Add a dish or two and they will wait for you here.</p>
      <ButtonLink to="/menu"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> View Menu</ButtonLink>
    </div>
  );
}

function Remove({ name, onClick }) {
  return (
    <button type="button" aria-label={`Remove ${name}`} onClick={onClick} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-turmeric-soft">
      <Trash2 aria-hidden="true" className="size-5" />
    </button>
  );
}

const list = new Intl.ListFormat('en-IN', { style: 'long', type: 'conjunction' });

/** Shown after "Order again": what could not be put into the cart as it was. */
function AgainNotice({ missing, fewer, maxQuantity }) {
  return (
    <div role="status" className="mx-auto mt-8 -mb-2 max-w-7xl px-4 text-maroon-deep sm:px-6">
      <div className="rounded-[2rem] bg-rose px-6 py-5 text-wine">
        <p className="font-display text-2xl leading-tight font-extrabold">Your earlier order is in the cart</p>
        <p>These are today’s prices.</p>
        {missing.length > 0 && <p className="font-semibold">Not available right now, so left out: {list.format(missing)}.</p>}
        {fewer.length > 0 && <p className="font-semibold">You can order at most {maxQuantity} of {list.format(fewer)}.</p>}
      </div>
    </div>
  );
}

/** Prices here come from the menu. Checkout asks the server for the exact total. */
function CartContents({ dishes }) {
  const { quantities, remove } = useCart();
  const { settings, status } = useSite();
  const lines = dishes.filter((dish) => quantities[dish.id]);
  const known = new Set(dishes.map((dish) => String(dish.id)));
  const goneIds = Object.keys(quantities).filter((id) => !known.has(id));

  const subtotal = lines.reduce((sum, dish) => sum + dish.pricePaise * quantities[dish.id], 0);
  const minimum = settings?.minOrderValuePaise ?? 0;
  const missing = Math.max(0, minimum - subtotal);
  const later = status?.scheduledOrdersEnabled;
  const soldOut = lines.some((dish) => !dish.inStock);

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 text-maroon-deep sm:px-6 lg:grid-cols-[1fr_24rem]">
      <ul className="divide-y-2 divide-turmeric-soft">
        {lines.map((dish) => (
          <li key={dish.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 first:pt-0">
            <Photo url={photoOf(dish)} sizes="5rem" className={`plate size-20 bg-white ${dish.inStock ? '' : 'grayscale'}`} />
            <div className="min-w-0 flex-1 basis-32">
              <h2 className="text-xl leading-tight font-bold">{dish.name}</h2>
              <p className="mt-1 flex items-center gap-2"><VegMark veg={dish.veg} /> {formatPaise(dish.pricePaise)} each</p>
              {!dish.inStock && <p className="font-semibold text-chilli">Sold out. Remove it to continue.</p>}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <QuantityControl dish={dish} />
              <p className="w-20 text-right font-display text-xl font-extrabold">{formatPaise(dish.pricePaise * quantities[dish.id])}</p>
              <Remove name={dish.name} onClick={() => remove(dish.id)} />
            </div>
          </li>
        ))}
        {goneIds.map((id) => (
          <li key={id} className="flex items-center justify-between gap-4 py-4">
            <p className="font-semibold text-chilli">A dish in your cart is no longer on the menu.</p>
            <Remove name="unavailable dish" onClick={() => remove(id)} />
          </li>
        ))}
      </ul>

      <section aria-labelledby="summary" className="self-start rounded-[2rem] bg-turmeric p-6 lg:sticky lg:top-24">
        <h2 id="summary" className="sr-only">Summary</h2>
        <p className="flex items-end justify-between gap-4 font-display font-extrabold">
          <span className="text-xl">Dishes</span>
          <span className="text-4xl leading-none">{formatPaise(subtotal)}</span>
        </p>
        <p className="mt-2 leading-snug">Delivery is worked out from your address at checkout, where you can also use a promo code.</p>
        {missing > 0 && (
          <div className="mt-4">
            <p className="font-bold">Add {formatPaise(missing)} more to reach the {formatPaise(minimum)} minimum.</p>
            <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-leaf transition-[width] duration-700 ease-bounce" style={{ width: `${(subtotal / minimum) * 100}%` }} />
            </div>
          </div>
        )}
        {status && !status.open && (
          <p className="mt-4 rounded-3xl bg-white p-4 leading-snug">
            <OpenStatus detailed />. {later ? 'You can choose a later delivery time at checkout.' : 'Your cart is kept until then.'}
          </p>
        )}
        <div className="mt-6 grid gap-3">
          {missing === 0 && !soldOut && (!status || status.open || later) && goneIds.length === 0 && <ButtonLink to="/checkout"><ShoppingBag aria-hidden="true" className="size-5 shrink-0" /> Go to checkout</ButtonLink>}
          <ButtonLink to="/menu" variant="outline"><Plus aria-hidden="true" className="size-5 shrink-0" /> Add more dishes</ButtonLink>
        </div>
      </section>
    </div>
  );
}

export default function CartPage() {
  const { count, maxQuantity } = useCart();
  const again = useLocation().state?.again;
  const { data, error, loading, retry } = useApi(count > 0 ? '/api/dishes' : null, loadMenu);
  return (
    <>
      <PageMeta title="Your cart" description="The dishes you have chosen." hidden />
      <PageHeader title="Your cart" />
      {count === 0 ? (
        <EmptyCart />
      ) : (
        <>
          {loading && <div aria-busy="true" aria-label="Loading" className="mx-auto my-10 h-72 max-w-7xl animate-pulse rounded-[2rem] bg-turmeric-soft" />}
          {error && <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><ErrorNotice message={error.message} onRetry={retry} /></div>}
          {again && <AgainNotice {...again} maxQuantity={maxQuantity} />}
          {data && <CartContents dishes={data} />}
        </>
      )}
    </>
  );
}
