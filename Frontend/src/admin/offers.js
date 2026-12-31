import { GREEN, GREY, YELLOW } from '../lib/colours.js';
import { formatDate, formatPaise } from '../lib/format.js';
import { indiaDay } from '../lib/indiaDays.js';

/** Where an offer stands. Visitors only see the ones that are ON. */
export const OFFER_STATES = {
  ON: { label: 'On the homepage', theme: GREEN, quiet: true },
  SOON: { label: 'Starts later', theme: YELLOW },
  ENDED: { label: 'Ended', theme: GREY },
  OFF: { label: 'Switched off', theme: GREY },
};

export function offerState({ active, startsAt, endsAt }, now = new Date()) {
  if (new Date(endsAt) <= now) return 'ENDED';
  if (!active) return 'OFF';
  return new Date(startsAt) > now ? 'SOON' : 'ON';
}

/** Where a promo code stands. Customers can only use the ones that are ON. */
export const CODE_STATES = {
  ON: { label: 'Works now', theme: GREEN, quiet: true },
  USED_UP: { label: 'Used up', theme: GREY },
  ENDED: { label: 'Ended', theme: GREY },
  OFF: { label: 'Switched off', theme: GREY },
};

export function codeState({ active, expiresAt, usageLimit, usedCount }, now = new Date()) {
  if (expiresAt && new Date(expiresAt) <= now) return 'ENDED';
  if (usageLimit && usedCount >= usageLimit) return 'USED_UP';
  return active ? 'ON' : 'OFF';
}

/** Such as "10%" or "₹50". */
export const amountOf = ({ discountType, percentOff, flatOffPaise }) =>
  discountType === 'PERCENT' ? `${Number(percentOff)}%` : formatPaise(flatOffPaise);

/** What a customer has to know about a promo code, and how often it was used. */
export const codeRules = ({ minOrderPaise, expiresAt, usageLimit, usedCount }) => [
  `${minOrderPaise > 0 ? `On orders from ${formatPaise(minOrderPaise)}` : 'On every order'}${expiresAt ? `, until ${formatDate(expiresAt)}` : ''}`,
  `Used ${usedCount}${usageLimit ? ` of ${usageLimit}` : ''} ${(usageLimit ?? usedCount) === 1 ? 'time' : 'times'}`,
];

/** The day of a stored moment for a date box, or an empty box. */
export const dayOf = (time) => (time ? indiaDay(time) : '');
