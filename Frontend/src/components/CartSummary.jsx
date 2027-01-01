import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { formatPaise } from '../lib/format.js';
import ButtonLink from './ButtonLink.jsx';
import CheckoutLink from './CheckoutLink.jsx';
import OpenStatus from './OpenStatus.jsx';

/** What is in the cart, from the dishes of the menu. `goneIds` are of dishes that left the menu. */
export function useCartLines(dishes) {
  const { quantities } = useCart();
  const lines = dishes.filter((dish) => quantities[dish.id]);
  const known = new Set(dishes.map((dish) => String(dish.id)));
  return {
    lines,
    goneIds: Object.keys(quantities).filter((id) => !known.has(id)),
    subtotal: lines.reduce((sum, dish) => sum + dish.pricePaise * quantities[dish.id], 0),
  };
}

/** Whether the order can go to checkout now, and how much is missing to the minimum. */
export function useCheckoutReady({ lines, goneIds, subtotal }) {
  const { settings, status } = useSite();
  const { quantities } = useCart();
  const minimum = settings?.minOrderValuePaise ?? 0;
  const missing = Math.max(0, minimum - subtotal);
  const later = status?.scheduledOrdersEnabled;
  const ready = missing === 0 && goneIds.length === 0 && lines.every((dish) => dish.inStock && (!dish.left || quantities[dish.id] <= dish.left)) && (!status || status.open || later);
  return { ready, minimum, missing, later };
}

/** The total, what is still missing, and the way to checkout, which asks the server for the exact total. `short` saves room. */
export default function CartSummary({ short = false, children, ...cart }) {
  const { status } = useSite();
  const { ready, minimum, missing, later } = useCheckoutReady(cart);
  const { subtotal } = cart;
  return (
    <>
      <p className="flex items-end justify-between gap-4 font-display font-extrabold">
        <span className="text-xl">Dishes</span>
        <span className={`leading-none ${short ? 'text-3xl' : 'text-4xl'}`}>{formatPaise(subtotal)}</span>
      </p>
      <p className="mt-2 leading-snug">{short ? 'Delivery is added at checkout.' : 'Delivery is worked out from your address at checkout, where you can also use a promo code.'}</p>
      {missing > 0 && (
        <div className="mt-4">
          <p className="font-bold">Add {formatPaise(missing)} more to reach the {formatPaise(minimum)} minimum.</p>
          <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-orange transition-[width] duration-700 ease-bounce" style={{ width: `${(subtotal / minimum) * 100}%` }} />
          </div>
        </div>
      )}
      {status && !status.open && (
        <p className="mt-4 rounded-3xl bg-white p-4 leading-snug">
          <OpenStatus detailed />. {later ? 'You can choose a later delivery time at checkout.' : 'Your cart is kept until then.'}
        </p>
      )}
      <div className={`grid gap-3 empty:hidden ${short ? 'mt-4' : 'mt-6'}`}>
        {/* Smaller screens have this step at the bottom */}
        {ready && <CheckoutLink as={ButtonLink} subtotal={subtotal} className="shine max-lg:hidden"><ShoppingBag aria-hidden="true" className="size-5 shrink-0" /> Go to checkout</CheckoutLink>}
        {children}
      </div>
    </>
  );
}
