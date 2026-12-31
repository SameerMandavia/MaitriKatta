import Badge from './Badge.jsx';
import { STOCK_STATES, stockState } from './stock.js';

/** How the stock of a dish is doing. */
export default function StockBadge({ dish, className }) {
  const state = stockState(dish);
  const { label, theme } = STOCK_STATES[state];
  return <Badge theme={theme} quiet={state === 'OK'} className={className}>{label}</Badge>;
}
