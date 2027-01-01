import { Minus, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext.jsx';
import AddToCartButton from './AddToCartButton.jsx';

const STEP = 'grid size-11 cursor-pointer place-items-center rounded-full transition-colors duration-200 enabled:hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50';

/** "Add" until the dish is in the cart, then buttons for less and more. `quiet` is for next to a button that matters more. */
export default function QuantityControl({ dish, getImage, cartShown, quiet }) {
  const { quantities, maxQuantity, add, takeOne } = useCart();
  const quantity = quantities[dish.id] ?? 0;
  const boxRef = useRef(null);
  const usedRef = useRef(false);

  // The button that was pressed disappears when the control changes shape, so keyboard focus moves on
  const inCart = quantity > 0;
  useEffect(() => {
    if (usedRef.current) boxRef.current?.querySelector('[data-focus]')?.focus();
  }, [inCart]);
  // Only right after a press here: the dish can also be changed elsewhere on the page
  useEffect(() => {
    usedRef.current = false;
  }, [quantity]);

  return (
    <div ref={boxRef} onClick={() => (usedRef.current = true)}>
      {inCart ? (
        <div role="group" aria-label={`Quantity of ${dish.name}`} className="flex items-center w-fit rounded-full bg-orange p-0.5 text-white">
          <button type="button" aria-label={`One less ${dish.name}`} onClick={() => takeOne(dish.id)} className={STEP}>
            <Minus aria-hidden="true" className="size-5" strokeWidth={3} />
          </button>
          <span aria-live="polite" className="min-w-7 text-center font-display text-xl leading-none font-bold">{quantity}</span>
          <button
            type="button"
            data-focus
            aria-label={`One more ${dish.name}`}
            disabled={quantity >= Math.min(maxQuantity, dish.left ?? maxQuantity) || !dish.inStock}
            onClick={() => add(dish.id)}
            className={STEP}
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={3} />
          </button>
        </div>
      ) : (
        <AddToCartButton data-focus cartShown={cartShown} dish={dish} getImage={getImage} className={`disabled:bg-black/10 disabled:text-ink ${quiet ? 'border-2 border-coal px-4! disabled:border-transparent' : 'bg-orange text-white'}`} />
      )}
    </div>
  );
}
