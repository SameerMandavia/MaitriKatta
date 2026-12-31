import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPaise } from '../lib/format.js';
import { photoOf } from '../lib/menu.js';
import CartSummary, { useCartLines } from './CartSummary.jsx';
import Photo from './Photo.jsx';
import QuantityControl from './QuantityControl.jsx';

/** The cart next to the menu, on wide screens. */
export default function OrderPanel({ dishes }) {
  const { quantities, count } = useCart();
  const cart = useCartLines(dishes);
  const titleRef = useRef(null);
  const usedRef = useRef(false);
  // A dish that is taken out disappears with the button that was pressed, so keyboard focus moves on
  const shown = cart.lines.length;
  useEffect(() => {
    if (usedRef.current && document.activeElement === document.body) titleRef.current.focus({ preventScroll: true });
    usedRef.current = false;
  }, [shown]);

  return (
    <section aria-labelledby="your-order" className="sticky top-[calc(var(--nav)+var(--categories)+1rem)] flex max-h-[calc(100dvh-var(--nav)-var(--categories)-2rem)] w-88 shrink-0 flex-col self-start overflow-hidden rounded-[2rem] border border-maroon-deep/15 bg-white shadow-soft">
      <div className="flex items-center justify-between px-6 py-3">
        <h2 ref={titleRef} id="your-order" tabIndex={-1} className="text-3xl leading-none font-extrabold outline-none">Your order</h2>
        {count > 0 && <Link to="/cart" className="inline-flex min-h-11 items-center font-display font-bold underline underline-offset-4">View cart</Link>}
      </div>
      {count === 0 ? (
        <p className="px-6 pb-6">Nothing on your plate yet. Add a dish and it shows here.</p>
      ) : (
        <>
          <ul onClick={() => (usedRef.current = true)} className="min-h-24 divide-y divide-maroon-deep/15 overflow-y-auto border-t border-maroon-deep/15 px-6">
            {cart.lines.map((dish) => (
              <li key={dish.id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3">
                <Photo url={photoOf(dish)} sizes="3rem" className={`plate size-12 border-[3px]! bg-white ${dish.inStock ? '' : 'grayscale'}`} />
                <div className="col-span-2">
                  <h3 className="leading-tight font-bold wrap-anywhere">{dish.name}</h3>
                  {!dish.inStock && <p className="leading-tight font-semibold text-chilli">Sold out</p>}
                </div>
                <div className="col-start-2 w-fit"><QuantityControl dish={dish} /></div>
                <p className="font-display text-xl font-extrabold">{formatPaise(dish.pricePaise * quantities[dish.id])}</p>
              </li>
            ))}
            {cart.goneIds.length > 0 && <li className="py-3 font-semibold text-chilli">Something in your cart is no longer on the menu. Remove it in the cart.</li>}
          </ul>
          <div className="shrink-0 bg-turmeric px-6 py-5">
            <CartSummary short {...cart} />
          </div>
        </>
      )}
    </section>
  );
}
