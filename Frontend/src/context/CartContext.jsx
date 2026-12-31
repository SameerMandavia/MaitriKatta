import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSite } from './SiteContext.jsx';

const CartContext = createContext(null);
const STORAGE_KEY = 'mk_cart';
const DEFAULT_MAX_QUANTITY = 10; // until the settings have loaded

/** Reads saved quantities, ignoring anything that is not a positive whole number. */
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    return Object.fromEntries(Object.entries(saved).filter(([, quantity]) => Number.isInteger(quantity) && quantity > 0));
  } catch {
    return {};
  }
}

/** Keeps `{ dishId: quantity }` only. Names, prices and stock always come from the server. */
export function CartProvider({ children }) {
  const maxQuantity = useSite().settings?.maxQuantityPerItem ?? DEFAULT_MAX_QUANTITY;
  const [quantities, setQuantities] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(quantities));
    } catch {
      // Storage is blocked: the cart lasts for this visit only
    }
  }, [quantities]);

  /** `change` turns the old quantity into the new one. Zero takes the dish out of the cart. */
  const update = useCallback(
    (dishId, change) =>
      setQuantities(({ [dishId]: old = 0, ...others }) => {
        const quantity = Math.min(change(old), maxQuantity);
        return quantity > 0 ? { ...others, [dishId]: quantity } : others;
      }),
    [maxQuantity],
  );

  const cart = useMemo(
    () => ({
      quantities,
      maxQuantity,
      count: Object.values(quantities).reduce((sum, n) => sum + n, 0),
      add: (dishId) => update(dishId, (n) => n + 1),
      takeOne: (dishId) => update(dishId, (n) => n - 1),
      /** Makes sure that at least these dishes are in the cart. Doing it twice does not double them. */
      addAll: (items) =>
        setQuantities((old) => ({
          ...old,
          ...Object.fromEntries(items.map(({ dishId, quantity }) => [dishId, Math.max(old[dishId] ?? 0, Math.min(quantity, maxQuantity))])),
        })),
      remove: (dishId) => update(dishId, () => 0),
      clear: () => setQuantities({}),
    }),
    [quantities, maxQuantity, update],
  );
  return <CartContext value={cart}>{children}</CartContext>;
}

export function useCart() {
  return useContext(CartContext);
}
