const STORAGE_KEY = 'mk_checkout';

/** One per order, so that sending it twice places it once. */
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/**
 * The idempotency key for ordering this cart. It stays the same while the cart does, even after a reload, so
 * trying again when the reply to an order got lost finds that order instead of placing a second one.
 */
export function checkoutKey(quantities) {
  const cart = JSON.stringify(quantities);
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (saved?.cart === cart) return saved.key;
  } catch {
    // Nothing usable was saved
  }
  const key = newKey();
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ key, cart }));
  } catch {
    // Storage is blocked: the server still stops double orders sent with one key
  }
  return key;
}

export function forgetCheckoutKey() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing was saved
  }
}
