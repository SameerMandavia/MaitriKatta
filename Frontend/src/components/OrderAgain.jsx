import { RotateCw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { loadMenu } from '../lib/menu.js';
import { buttonClass } from './ButtonLink.jsx';

/** Puts the dishes of an earlier order into the cart, as far as they can be ordered today. The cart says what is missing. */
export default function OrderAgain({ order, variant, className = '' }) {
  const { addAll, maxQuantity } = useCart();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    try {
      const available = new Set((await loadMenu('/api/dishes')).filter((dish) => dish.inStock).map((dish) => dish.id));
      const items = order.items.filter(({ dishId }) => available.has(dishId));
      if (items.length === 0) {
        setFailure(order.items.length === 1 ? 'This dish is not available right now.' : 'None of these dishes is available right now.');
      } else {
        addAll(items);
        const missing = order.items.filter((item) => !items.includes(item)).map(({ name }) => name);
        const fewer = items.filter(({ quantity }) => quantity > maxQuantity).map(({ name }) => name);
        navigate('/cart', { state: { again: { missing, fewer } } });
      }
    } catch (error) {
      setFailure(error.message);
    }
    setBusy(false);
  };

  return (
    <>
      <button type="button" aria-label={`Order again: ${order.orderNumber}`} aria-disabled={busy} onClick={run} className={`${buttonClass(variant)} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60 ${className}`}>
        <RotateCw aria-hidden="true" className={`size-5 shrink-0 ${busy ? 'animate-spin' : ''}`} /> Order again
      </button>
      {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
    </>
  );
}
