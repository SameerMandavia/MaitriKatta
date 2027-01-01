import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatPaise } from '../lib/format.js';
import BottomLink from './BottomLink.jsx';
import { useCartLines } from './CartSummary.jsx';

/** On phones and tablets: what is in the cart, always in reach at the bottom of the menu. */
export default function CartBar({ dishes }) {
  const { count } = useCart();
  const { subtotal } = useCartLines(dishes);
  return <BottomLink show={count > 0} to="/cart" icon={ShoppingBag} label="View cart">{count} {count === 1 ? 'item' : 'items'}, {formatPaise(subtotal)}</BottomLink>;
}
