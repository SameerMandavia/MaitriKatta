import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPaise } from '../lib/format.js';

/** On phones and tablets: what is in the cart, always in reach at the bottom of the menu. */
export default function CartBar({ dishes }) {
  const { quantities, count } = useCart();
  const total = dishes.reduce((sum, dish) => sum + dish.pricePaise * (quantities[dish.id] ?? 0), 0);
  return (
    <div role="status" className="pointer-events-none sticky bottom-(--tabs) z-30 mx-auto max-w-xl px-3 pb-3 lg:hidden">
      {count > 0 && (
        <Link
          to="/cart"
          className="toast-in pointer-events-auto flex min-h-14 items-center gap-3 rounded-full border-2 border-white/25 bg-maroon-deep py-1 pr-1.5 pl-5 font-display text-lg font-bold text-cream shadow-soft"
        >
          <ShoppingBag aria-hidden="true" className="size-5 shrink-0" />
          <span className="flex-1">{count} {count === 1 ? 'item' : 'items'}, {formatPaise(total)}</span>{' '}
          <span className="rounded-full bg-turmeric px-5 py-2 leading-tight text-maroon-deep">View cart</span>
        </Link>
      )}
    </div>
  );
}
