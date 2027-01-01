import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { flyToCart } from '../lib/flyToCart.js';
import { formatPaise } from '../lib/format.js';
import { photoOf } from '../lib/menu.js';
import { suggest } from '../lib/suggest.js';
import Bestseller from './Bestseller.jsx';
import { buttonClass } from './ButtonLink.jsx';
import Photo from './Photo.jsx';
import QuantityControl from './QuantityControl.jsx';
import StockNote from './StockNote.jsx';
import VegMark from './VegMark.jsx';

const STEP = 'grid size-11 cursor-pointer place-items-center rounded-full enabled:hover:bg-peach disabled:cursor-not-allowed disabled:opacity-40';

/** How many to add, and the button that does it. The button says why when no more can be added. */
function AddRow({ dish, onAdd }) {
  const { quantities, maxQuantity } = useCart();
  const [wanted, setWanted] = useState(1);
  const inCart = quantities[dish.id] ?? 0;
  const limit = Math.min(maxQuantity, dish.left ?? maxQuantity);
  const room = dish.inStock ? Math.max(limit - inCart, 0) : 0;
  const number = Math.min(wanted, room);
  const full = limit < maxQuantity ? `Only ${limit} left` : `Limit of ${maxQuantity}`;
  return (
    <div className="sticky bottom-0 mt-auto border-t border-coal/15 bg-white px-5 pt-3 pb-5 md:px-8 md:pb-7">
      {inCart > 0 && <p className="mb-2 font-semibold">{inCart} already in your cart</p>}
      <div className="flex items-center gap-3">
        {room > 0 && (
          <div role="group" aria-label="How many" className="flex shrink-0 items-center rounded-full border-2 border-coal p-px">
            <button type="button" aria-label="One less" disabled={number <= 1} onClick={() => setWanted(number - 1)} className={STEP}><Minus aria-hidden="true" strokeWidth={3} className="size-5" /></button>
            <span aria-live="polite" className="min-w-6 text-center font-display text-xl leading-none font-bold">{number}</span>
            <button type="button" aria-label="One more" disabled={number >= room} onClick={() => setWanted(number + 1)} className={STEP}><Plus aria-hidden="true" strokeWidth={3} className="size-5" /></button>
          </div>
        )}
        <button
          type="button"
          disabled={room === 0}
          onClick={() => onAdd(number)}
          className={`${buttonClass()} min-w-0 flex-1 cursor-pointer px-4! disabled:cursor-not-allowed disabled:bg-black/10 disabled:text-ink`}
        >
          {room > 0 ? `Add, ${formatPaise(dish.pricePaise * number)}` : dish.inStock ? full : 'Sold out'}
        </button>
      </div>
    </div>
  );
}

/** Stays as it was when this opened, so that nothing moves away while dishes are added. */
function GoesWell({ dish, dishes }) {
  const { quantities } = useCart();
  const [shown] = useState(() => suggest(dishes, { ...quantities, [dish.id]: 1 }).slice(0, 3));
  if (shown.length === 0) return null;
  return (
    <section aria-label="Goes well with this" className="mt-5">
      <h3 className="mb-1 text-xl leading-tight font-bold">Goes well with this</h3>
      <ul className="divide-y divide-coal/15 max-md:[&>:nth-child(3)]:hidden">
        {shown.map((other) => (
          <li key={other.id} className="flex items-center gap-3 py-2">
            <Photo url={photoOf(other)} sizes="3.25rem" className="size-13 shrink-0 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight font-bold wrap-anywhere">{other.name}</p>
              <p className="flex items-center gap-1.5 text-base leading-tight"><VegMark veg={other.veg} /> {formatPaise(other.pricePaise)}</p>
            </div>
            <QuantityControl quiet cartShown dish={other} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Everything about one dish: a sheet from the bottom on phones, a dialog elsewhere. `getImage` returns its photo on the page, which flies into the cart. */
export default function DishPopup({ dish, dishes, getImage, onClose }) {
  const { add } = useCart();
  const id = useId();
  const ref = useRef(null);
  const titleRef = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
    titleRef.current.focus({ preventScroll: true });
  }, []);
  const close = () => {
    ref.current.close?.(); // gives the focus back
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => event.target === ref.current && close()} // beside it
      className="sheet-in mt-auto mb-0 max-h-[calc(100dvh-2rem)] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white p-0 text-coal shadow-soft backdrop:bg-coal/70 md:m-auto md:w-[min(56rem,calc(100vw-3rem))] md:rounded-[2rem]"
    >
      <div className="sticky top-0 z-20 h-0">
        <button type="button" aria-label="Close" onClick={close} className="absolute top-3.5 right-3.5 grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-soft hover:bg-peach"><X aria-hidden="true" className="size-6" /></button>
      </div>
      <div className="md:grid md:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
        <div>
          <Photo
            url={photoOf(dish)}
            sizes="(min-width: 48rem) 25rem, 100vw"
            className={`h-[min(17rem,38dvh)] w-full object-cover md:sticky md:top-0 md:h-full md:max-h-[calc(100dvh-2rem)] md:min-h-96 ${dish.inStock ? '' : 'grayscale'}`}
          />
        </div>
        <div className="flex flex-col">
          <div className="px-5 pt-5 pb-4 md:px-8 md:pt-8">
            {dish.bestseller && <Bestseller className="mb-2" />}
            <h2 ref={titleRef} id={id} tabIndex={-1} className="flex items-start gap-2.5 text-3xl leading-[1.05] font-extrabold wrap-anywhere outline-none md:pr-10 md:text-4xl"><VegMark veg={dish.veg} className="mt-1 size-6!" /> {dish.name}</h2>
            <p className="mt-2 text-lg leading-snug whitespace-pre-line">{dish.description}</p>
            <StockNote dish={dish} className="mt-3" />
            <GoesWell dish={dish} dishes={dishes} />
          </div>
          <AddRow
            dish={dish}
            onAdd={(number) => {
              add(dish.id, number);
              close();
              flyToCart(getImage?.());
            }}
          />
        </div>
      </div>
    </dialog>
  );
}
