import { Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import CartSummary, { useCartLines } from '../components/CartSummary.jsx';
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

/** Prices here come from the menu. */
function CartContents({ dishes }) {
  const { quantities, remove } = useCart();
  const cart = useCartLines(dishes);
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 text-maroon-deep sm:px-6 lg:grid-cols-[1fr_24rem]">
      <ul className="divide-y-2 divide-turmeric-soft">
        {cart.lines.map((dish) => (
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
        {cart.goneIds.map((id) => (
          <li key={id} className="flex items-center justify-between gap-4 py-4">
            <p className="font-semibold text-chilli">A dish in your cart is no longer on the menu.</p>
            <Remove name="unavailable dish" onClick={() => remove(id)} />
          </li>
        ))}
      </ul>

      <section aria-labelledby="summary" className="self-start rounded-[2rem] bg-turmeric p-6 lg:sticky lg:top-24">
        <h2 id="summary" className="sr-only">Summary</h2>
        <CartSummary {...cart}>
          <ButtonLink to="/menu" variant="outline"><Plus aria-hidden="true" className="size-5 shrink-0" /> Add more dishes</ButtonLink>
        </CartSummary>
      </section>
    </div>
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
          {loading && <div aria-busy="true" aria-label="Loading" className="mx-auto my-10 h-72 max-w-7xl animate-pulse rounded-[2rem] bg-turmeric-soft" />}
          {error && <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><ErrorNotice message={error.message} onRetry={retry} /></div>}
          {again && <AgainNotice {...again} maxQuantity={maxQuantity} />}
          {data && <CartContents dishes={data} />}
        </>
      )}
    </>
  );
}
