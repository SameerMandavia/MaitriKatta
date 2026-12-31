import { Minus, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext.jsx';
import AddToCartButton from './AddToCartButton.jsx';

const STEP = 'grid size-11 cursor-pointer place-items-center rounded-full transition-colors duration-200 enabled:hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50';

/** "Add" until the dish is in the cart, then buttons for less and more. */
export default function QuantityControl({ dish, getImage }) {
  const { quantities, maxQuantity, add, takeOne } = useCart();
  const quantity = quantities[dish.id] ?? 0;
  const boxRef = useRef(null);
  const usedRef = useRef(false);

  // The button that was pressed disappears when the control changes shape, so keyboard focus moves on
  const inCart = quantity > 0;
  useEffect(() => {
    if (usedRef.current) boxRef.current?.querySelector('[data-focus]')?.focus();
  }, [inCart]);

  return (
    <div ref={boxRef} onClick={() => (usedRef.current = true)}>
      {inCart ? (
        <div role="group" aria-label={`Quantity of ${dish.name}`} className="flex items-center rounded-full bg-maroon p-0.5 text-white">
          <button type="button" aria-label={`One less ${dish.name}`} onClick={() => takeOne(dish.id)} className={STEP}>
            <Minus aria-hidden="true" className="size-5" strokeWidth={3} />
          </button>
          <span aria-live="polite" className="min-w-7 text-center font-display text-xl leading-none font-bold">{quantity}</span>
          <button
            type="button"
            data-focus
            aria-label={`One more ${dish.name}`}
            disabled={quantity >= maxQuantity || !dish.inStock}
            onClick={() => add(dish.id)}
            className={STEP}
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={3} />
          </button>
        </div>
      ) : (
        <AddToCartButton data-focus hasBar dish={dish} getImage={getImage} className="bg-maroon text-white disabled:bg-black/10 disabled:text-ink" />
      )}
    </div>
  );
}
