import { Plus, ShoppingBag, Trash2, UtensilsCrossed } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import BottomLink from '../components/BottomLink.jsx';
import ButtonLink from '../components/ButtonLink.jsx';
import CartSummary, { useCartLines, useCheckoutReady } from '../components/CartSummary.jsx';
import CheckoutLink from '../components/CheckoutLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import VegMark from '../components/VegMark.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatPaise } from '../lib/format.js';
import { loadAll, photoOf } from '../lib/menu.js';
import { suggest } from '../lib/suggest.js';

function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center text-coal">
      <div aria-hidden="true" className="plate mb-8 grid w-56 max-w-full place-items-center bg-peach">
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
    <button type="button" aria-label={`Remove ${name}`} onClick={onClick} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-peach">
      <Trash2 aria-hidden="true" className="size-5" />
    </button>
  );
}

const list = new Intl.ListFormat('en-IN', { style: 'long', type: 'conjunction' });

/** Shown after "Order again": what could not be put into the cart as it was. */
function AgainNotice({ missing, fewer, maxQuantity }) {
  return (
    <div role="status" className="mx-auto mt-8 -mb-2 max-w-7xl px-4 text-coal sm:px-6">
      <div className="rounded-[2rem] bg-apricot px-6 py-5 text-coal">
        <p className="font-display text-2xl leading-tight font-extrabold">Your earlier order is in the cart</p>
        <p>These are today’s prices.</p>
        {missing.length > 0 && <p className="font-semibold">Not available right now, so left out: {list.format(missing)}.</p>}
        {fewer.length > 0 && <p className="font-semibold">You can order at most {maxQuantity} of {list.format(fewer)}.</p>}
      </div>
    </div>
  );
}

/** Stays as it was when the page opened, so that nothing moves away while dishes are added. */
function Suggestions({ dishes }) {
  const { quantities } = useCart();
  const [shown] = useState(() => suggest(dishes, quantities));
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="suggestions" className="mt-8">
      <h2 id="suggestions" className="mb-3 text-2xl leading-none font-extrabold sm:text-3xl">Goes well with this</h2>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0 lg:pb-0 xl:grid-cols-4 lg:max-xl:[&>:nth-child(n+4)]:hidden xl:[&>:nth-child(n+5)]:hidden">
        {shown.map((dish) => <Suggestion key={dish.id} dish={dish} />)}
      </ul>
    </section>
  );
}

function Suggestion({ dish }) {
  const photoRef = useRef(null);
  return (
    <li className="flex w-40 shrink-0 lg:w-auto snap-start scroll-mx-4 sm:scroll-mx-6 flex-col items-center rounded-3xl border border-coal/15 p-3 text-center">
      <Photo ref={photoRef} url={photoOf(dish)} sizes="5rem" loading="lazy" className="plate size-20 border-[4px]! bg-white" />
      <h3 className="mt-2 text-lg leading-tight font-bold">{dish.name}</h3>
      <p className="mt-auto flex items-center gap-2 py-2"><VegMark veg={dish.veg} /> {formatPaise(dish.pricePaise)}</p>
      <QuantityControl cartShown dish={dish} getImage={() => photoRef.current} />
    </li>
  );
}

/** Prices here come from the menu. */
function CartContents({ dishes }) {
  const { quantities, remove } = useCart();
  const cart = useCartLines(dishes);
  const { ready } = useCheckoutReady(cart);
  return (
    <>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-6 text-coal sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:py-10">
        <div>
          <ul className="divide-y divide-coal/15 sm:rounded-[2rem] sm:border sm:border-coal/15 sm:px-6 sm:py-1">
            {cart.lines.map((dish) => (
              <li key={dish.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4 sm:gap-x-4">
                <Photo url={photoOf(dish)} sizes="5rem" className={`plate size-16 border-[4px]! bg-white sm:size-20 ${dish.inStock ? '' : 'grayscale'}`} />
                <div className="min-w-0 flex-1 basis-24">
                  <h2 className="text-lg leading-tight font-bold sm:text-xl">{dish.name}</h2>
                  <p className="mt-0.5 flex items-center gap-2"><VegMark veg={dish.veg} /> <span className="sm:hidden">{formatPaise(dish.pricePaise * quantities[dish.id])}</span><span className="max-sm:hidden">{formatPaise(dish.pricePaise)} each</span></p>
                  {!dish.inStock && <p className="leading-tight font-semibold text-chilli">Sold out. Remove it to continue.</p>}
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <QuantityControl dish={dish} />
                  <p className="w-20 text-right font-display text-xl font-extrabold max-sm:hidden">{formatPaise(dish.pricePaise * quantities[dish.id])}</p>
                  {/* On phones one less does it, unless the dish is in the way */}
                  <div className={dish.inStock ? 'max-sm:hidden' : ''}><Remove name={dish.name} onClick={() => remove(dish.id)} /></div>
                </div>
              </li>
            ))}
            {cart.goneIds.map((id) => (
              <li key={id} className="flex items-center justify-between gap-4 py-4">
                <p className="font-semibold text-chilli">A dish in your cart is no longer on the menu.</p>
                <Remove name="unavailable dish" onClick={() => remove(id)} />
              </li>
            ))}
          </ul>
          <Suggestions dishes={dishes} />
        </div>

        <section aria-labelledby="summary" className="self-start rounded-[2rem] bg-peach p-6 lg:sticky lg:top-24">
          <h2 id="summary" className="sr-only">Summary</h2>
          <CartSummary {...cart}>
            <ButtonLink to="/menu" variant="outline"><Plus aria-hidden="true" className="size-5 shrink-0" /> Add more dishes</ButtonLink>
          </CartSummary>
        </section>
      </div>
      <CheckoutLink as={BottomLink} subtotal={cart.subtotal} show={ready} icon={ShoppingBag} label="Go to checkout">{formatPaise(cart.subtotal)}</CheckoutLink>
    </>
  );
}

export default function CartPage() {
  const { count, maxQuantity } = useCart();
  const again = useLocation().state?.again;
  const { data, error, loading, retry } = useApi(count > 0 ? '/api/dishes' : null, loadAll);
  return (
    <>
      <PageMeta title="Your cart" description="The dishes you have chosen." hidden />
      <PageHeader title="Your cart" />
      {count === 0 ? (
        <EmptyCart />
      ) : (
        <>
          {loading && <div aria-busy="true" aria-label="Loading" className="mx-auto my-10 h-72 max-w-7xl animate-pulse rounded-[2rem] bg-peach" />}
          {error && <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><ErrorNotice message={error.message} onRetry={retry} /></div>}
          {again && <AgainNotice {...again} maxQuantity={maxQuantity} />}
          {data && <CartContents dishes={data} />}
        </>
      )}
    </>
  );
}
