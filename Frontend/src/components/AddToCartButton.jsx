import { Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { flyToCart } from '../lib/flyToCart.js';
import { showToast } from '../lib/toast.js';

/** `getImage` returns the photo that flies into the cart. `cartShown` is for pages that show the cart anyway, so they need no message. */
export default function AddToCartButton({ dish, getImage, label = 'Add', cartShown = false, className = '', ...props }) {
  const { quantities, maxQuantity, add } = useCart();
  const limit = Math.min(maxQuantity, dish.left ?? maxQuantity);
  const full = (quantities[dish.id] ?? 0) >= limit;
  const text = !dish.inStock ? 'Sold out' : full ? (limit < maxQuantity ? `Only ${limit} left` : `Limit of ${maxQuantity}`) : label;
  return (
    <button
      type="button"
      aria-label={`${text}: ${dish.name}`}
      disabled={!dish.inStock || full}
      onClick={() => {
        add(dish.id);
        flyToCart(getImage?.());
        if (!cartShown) showToast({ about: 'cart', text: `${dish.name} is in your cart`, imageUrl: dish.imageUrl, link: { to: '/cart', label: 'View cart' } });
      }}
      {...props}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full px-6 py-1 font-display text-button font-bold transition-transform duration-200 enabled:hover:scale-105 enabled:active:scale-95 disabled:cursor-not-allowed ${className}`}
    >
      {dish.inStock && !full && <Plus aria-hidden="true" className="size-5 shrink-0" />}
      {text}
    </button>
  );
}
