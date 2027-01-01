import { useCart } from '../context/CartContext.jsx';

const ALERT = 'leading-tight font-semibold text-chilli';

/** Says that a dish runs low, or that the cart asks for more of it than there is. `toDo` adds what to do about it. */
export default function StockNote({ dish, toDo = false, className = '' }) {
  const quantity = useCart().quantities[dish.id] ?? 0;
  // Without the dish in the cart, the button itself says that it is sold out
  if (!dish.inStock) return quantity > 0 && <p className={`${ALERT} ${className}`}>Sold out{toDo && '. Remove it to continue.'}</p>;
  if (!dish.left) return null;
  if (quantity > dish.left) return <p className={`${ALERT} ${className}`}>Only {dish.left} left{toDo && '. Take fewer to continue.'}</p>;
  return <p className={`w-fit rounded-full bg-amber px-2.5 py-0.5 text-base leading-tight font-semibold text-coal ${className}`}>Only {dish.left} left</p>;
}
