import { STATUS_LABELS } from '../components/orderStatus.jsx';
import { APRICOT, DARK, GREEN, GREY, ORANGE, YELLOW } from '../lib/colours.js';
import { LOOKS } from '../lib/looks.js';
import { formatDay, formatPaise, formatStamp } from '../lib/format.js';
import { DAYS, dayName, describeSlots } from '../lib/openingHours.js';
import { ROLES } from '../lib/roles.js';
import { REASONS } from './stock.js';
import { PART_NAMES } from './website.js';

/** What the log can be narrowed down to. The server is asked for the actions of a group. */
export const GROUPS = {
  orders: { label: 'Orders', theme: ORANGE, actions: ['ORDER_TAKEN_BY_PHONE', 'ORDER_STATUS_CHANGED', 'ORDER_STEP_UNDONE', 'ORDER_CASH_CHANGED', 'ORDER_CANCELLED', 'ORDER_DISHES_CHANGED', 'ORDER_DELIVERY_CHANGED', 'ORDER_MONEY_OFF_CHANGED', 'ORDER_NOTE_ADDED'] },
  menu: {
    label: 'Menu and stock',
    theme: YELLOW,
    actions: ['CATEGORY_CREATED', 'CATEGORY_UPDATED', 'CATEGORY_DELETED', 'DISH_CREATED', 'DISH_UPDATED', 'DISH_PRICE_CHANGED', 'DISH_DELETED', 'TOP_DISHES_CHANGED', 'STOCK_CHANGED'],
  },
  offers: { label: 'Offers', theme: GREEN, actions: ['PROMO_CODE_CREATED', 'PROMO_CODE_UPDATED', 'OFFER_CREATED', 'OFFER_UPDATED', 'OFFER_DELETED'] },
  customers: {
    label: 'Customers',
    theme: APRICOT,
    actions: ['CUSTOMER_PHONE_REVEALED', 'CUSTOMER_BLOCKED', 'CUSTOMER_UNBLOCKED', 'CUSTOMER_LOGIN_CODE', 'CONTACT_MESSAGE_HANDLED', 'CONTACT_MESSAGE_REOPENED', 'CONTACT_MESSAGE_DELETED', 'REVIEW_STATUS_CHANGED',
      'TESTIMONIAL_CREATED', 'TESTIMONIAL_UPDATED', 'TESTIMONIAL_DELETED', 'TESTIMONIALS_REORDERED'],
  },
  settings: { label: 'Settings', theme: GREY, actions: ['SETTING_UPDATED', 'POLICY_PAGE_UPDATED'] },
  staff: { label: 'Staff', theme: DARK, actions: ['ADMIN_CREATED', 'ADMIN_ROLE_CHANGED', 'ADMIN_ENABLED', 'ADMIN_DISABLED', 'ADMIN_PASSWORD_CHANGED', 'ADMIN_TWO_STEP_ON', 'ADMIN_TWO_STEP_OFF'] },
};

export const groupOf = (action) => Object.keys(GROUPS).find((key) => GROUPS[key].actions.includes(action));

const SETTINGS = {
  restaurantName: 'Restaurant name', announcementText: 'Announcement', restaurantAddress: 'Address', restaurantLatitude: 'Location (latitude)',
  restaurantLongitude: 'Location (longitude)', restaurantPhone: 'Phone number', fssaiNumber: 'FSSAI number', gstin: 'GSTIN', instagramUrl: 'Instagram link',
  facebookUrl: 'Facebook link', openingHours: 'Opening hours', closedDays: 'Closed days', freeDeliveryRadiusKm: 'Free delivery distance (km)',
  deliveryFeePerKmPaise: 'Delivery fee per km', minOrderValuePaise: 'Smallest order', maxDeliveryRadiusKm: 'Farthest delivery (km)',
  estimatedDeliveryMinutes: 'Delivery time (minutes)', maxQuantityPerItem: 'Most portions of one dish', gstRatePercent: 'GST (%)',
  cancellationFeePercent: 'Cancellation fee (%)', scheduledOrdersEnabled: 'Orders for later',
  ordersPausedUntil: 'Pause of new orders', marathiName: 'Name in Marathi', logoImageUrl: 'Logo', tagline: 'Line above the turntable',
  festivalLooks: 'Festivals and seasons', homeSections: 'Parts of the homepage', categoriesTitle: 'Heading of the categories', popularTitle: 'Heading of the top dishes', offersTitle: 'Heading of the offers',
  storyTitle: 'Heading of the story', testimonialsTitle: 'Heading of the quotes', visitTitle: 'Heading of the opening hours', storyText: 'Story', storyImageUrl: 'Photo of the story',
  storyImageText: 'Description of the story photo', trackingPlaced: 'Order message: placed', trackingPreparing: 'Order message: cooking', trackingOutForDelivery: 'Order message: on its way',
  trackingDelivered: 'Order message: delivered', trackingThanks: 'Order message: thank you', shareTitle: 'Title for shared links', shareText: 'Text for shared links',
  websiteClosed: 'Website closed', websiteClosedText: 'Words of the back soon page', shareImageUrl: 'Picture for shared links', whatsappNumber: 'WhatsApp number',
};
/** Settings that are newer than this page still read as words. */
const settingName = (key) => SETTINGS[key] ?? key.replace(/([A-Z])/g, ' $1').toLowerCase();

const found = (pattern, ...texts) => texts.map((text) => text?.match(pattern)?.[1]).find(Boolean);

/**
 * Tells what one entry is about, to be read after the name of the person: `before`, then `name`, which links to `to`
 * when there is a page for it, then `after`.
 */
export function describe({ action, entityId: id, actorId, oldValue: old, newValue: now }) {
  const say = (before, name = '', after = '', to = null) => ({ before, name, after, to });
  const order = `order ${id}`;
  const orderPage = `/admin/orders/${id}`;
  const dish = found(/^Name: (.*)$/m, now, old) ?? found(/^(.*): [^:]*$/, now, old) ?? 'a dish';
  const category = found(/^(.*) \(position/, now, old) ?? 'a category';
  const code = found(/^([^:]+):/, now, old);
  const [, person, newRole] = (now ?? '').match(/^(.*?)(?:: ([A-Z]+))?$/s);
  const role = ROLES[newRole]?.label;
  const offer = found(/^Title: (.*)$/m, now, old);
  switch (action) {
    case 'ORDER_TAKEN_BY_PHONE': return say('took', order, 'by phone', orderPage);
    case 'ORDER_STATUS_CHANGED': return say('moved', order, `to “${STATUS_LABELS[now] ?? now}”`, orderPage);
    case 'ORDER_CASH_CHANGED': return say('changed the cash of', order, '', orderPage);
    case 'ORDER_CANCELLED': return say('cancelled', order, '', orderPage);
    case 'ORDER_STEP_UNDONE': return say('moved', order, `back to “${STATUS_LABELS[now] ?? now}”`, orderPage);
    case 'ORDER_DISHES_CHANGED': return say('changed the dishes of', order, '', orderPage);
    case 'ORDER_DELIVERY_CHANGED': return say('changed the delivery details of', order, '', orderPage);
    case 'ORDER_MONEY_OFF_CHANGED': return say('changed the money off for', order, '', orderPage);
    case 'ORDER_NOTE_ADDED': return say('wrote a staff note on', order, '', orderPage);
    case 'CATEGORY_CREATED': return say('added the category', category, '', '/admin/menu/categories');
    case 'CATEGORY_UPDATED': return say('changed the category', category, '', '/admin/menu/categories');
    case 'CATEGORY_DELETED': return say('deleted the category', category);
    case 'DISH_CREATED': return say('added the dish', dish, '', `/admin/menu/${id}`);
    case 'DISH_UPDATED': return say('changed the dish', dish, '', `/admin/menu/${id}`);
    case 'DISH_PRICE_CHANGED': return say('changed the price of', dish, '', `/admin/menu/${id}`);
    case 'DISH_DELETED': return say('deleted the dish', dish);
    case 'TOP_DISHES_CHANGED': return say('changed the', 'top dishes', '', '/admin/settings/website');
    case 'STOCK_CHANGED': return say('changed the stock of', found(/^(.*): \d+ \(/s, now) ?? dish, '', `/admin/menu/${id}`);
    case 'PROMO_CODE_CREATED': return say('added the promo code', code, '', `/admin/offers/codes/${id}`);
    case 'PROMO_CODE_UPDATED': return say('changed the promo code', code, '', `/admin/offers/codes/${id}`);
    case 'OFFER_CREATED': return say('added the offer', offer, '', `/admin/offers/${id}`);
    case 'OFFER_UPDATED': return say('changed the offer', offer, '', `/admin/offers/${id}`);
    case 'OFFER_DELETED': return say('deleted the offer', offer);
    case 'CUSTOMER_PHONE_REVEALED': return say('looked at the phone number of', `customer ${id}`, '', `/admin/customers/${id}`);
    case 'CUSTOMER_BLOCKED': return say('blocked', `customer ${id}`, '', `/admin/customers/${id}`);
    case 'CUSTOMER_UNBLOCKED': return say('unblocked', `customer ${id}`, '', `/admin/customers/${id}`);
    case 'CUSTOMER_LOGIN_CODE': return say('gave a login code to', `customer ${id}`, '', `/admin/customers/${id}`);
    case 'CONTACT_MESSAGE_HANDLED': return say(`marked message ${id} as answered`);
    case 'CONTACT_MESSAGE_REOPENED': return say(`marked message ${id} as not answered`);
    case 'CONTACT_MESSAGE_DELETED': return say(`deleted message ${id}`);
    case 'REVIEW_STATUS_CHANGED': return say(now === 'APPROVED' ? `showed review ${id} on the homepage` : old === 'APPROVED' ? `took review ${id} off the homepage` : `kept review ${id} private`);
    case 'TESTIMONIAL_CREATED': return say('added a homepage quote by', code);
    case 'TESTIMONIAL_UPDATED': return say('changed the homepage quote by', code);
    case 'TESTIMONIAL_DELETED': return say('deleted the homepage quote by', code);
    case 'TESTIMONIALS_REORDERED': return say('changed the order of the', 'homepage quotes', '', '/admin/reviews/quotes');
    case 'SETTING_UPDATED':
      if (id === 'websiteClosed') return say(now === 'true' ? 'closed the website' : 'opened the website again');
      if (id === 'ordersPausedUntil') return say(now ? 'paused new orders' : 'ended the pause of new orders');
      return say('changed the setting', settingName(id));
    case 'POLICY_PAGE_UPDATED': return say('edited the policy page', id, '', `/admin/settings/policies/${id}`);
    case 'ADMIN_CREATED': return say('added the staff account of', person, role && `as ${role}`);
    case 'ADMIN_ROLE_CHANGED': return say('changed the role of', person, role && `to ${role}`);
    case 'ADMIN_ENABLED': return say('switched on the account of', now);
    case 'ADMIN_DISABLED': return say('switched off the account of', now);
    case 'ADMIN_PASSWORD_CHANGED': return String(actorId) === id ? say('changed their own password') : say('set a new password for', now);
    case 'ADMIN_TWO_STEP_ON': return say('added a second step to their login');
    case 'ADMIN_TWO_STEP_OFF': return String(actorId) === id ? say('removed the second step of their login') : say('removed the second step of', now);
    default: return say(action.toLowerCase().replaceAll('_', ' '), id);
  }
}

function settingLines(key, value) {
  if (value === null) return [];
  if (key === 'ordersPausedUntil') return value ? [`Until ${formatStamp(value)}`] : [];
  if (key.endsWith('ImageUrl')) return [value ? 'Your own picture' : 'The standard picture'];
  if (value === '') return ['Empty'];
  if (key.endsWith('Paise')) return [formatPaise(Number(value))];
  if (value === 'true' || value === 'false') return [value === 'true' ? 'Yes' : 'No'];
  try {
    if (key === 'openingHours') return DAYS.map((day) => `${dayName(day)}: ${describeSlots(JSON.parse(value)[day])}`);
    if (key === 'homeSections') return JSON.parse(value).map(({ id, shown }, i) => `${i + 1}. ${PART_NAMES[id] ?? id}${shown ? '' : ' (hidden)'}`);
    if (key === 'festivalLooks') {
      const looks = JSON.parse(value).map(({ look, on, from, to, greeting }) => `${LOOKS[look]?.name ?? look}: ${on ? `${formatDay(from)} to ${formatDay(to)}` : 'off'}${greeting && `, “${greeting}”`}`);
      return looks.length ? looks : ['None'];
    }
    if (key === 'closedDays') {
      const days = JSON.parse(value).map(({ date, reason }) => `${formatDay(date)}${reason ? `: ${reason}` : ''}`);
      return days.length ? days : ['None'];
    }
  } catch {
    // Written by another version: shown as it is
  }
  return value.split('\n');
}

const readable = (line) => line
  .replace(/^Image: \/.*/, 'Image: a photo')
  .replace(/\((RESTOCK|ADJUSTMENT)\b/, (_, reason) => `(${REASONS[reason].toLowerCase()}`)
  .replace(/: true$/, ': yes')
  .replace(/: false$/, ': no')
  .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/, formatStamp);

/** Whether the owner can bring back what was there before. Closing and pausing have buttons of their own. */
export const canRestore = ({ action, entityId, oldValue }) => action === 'SETTING_UPDATED' && oldValue !== null && !['ordersPausedUntil', 'websiteClosed'].includes(entityId);

/** Entries whose sentence says it all */
const NO_DETAILS = [...GROUPS.staff.actions, 'ORDER_STATUS_CHANGED', 'ORDER_STEP_UNDONE', 'REVIEW_STATUS_CHANGED', 'TESTIMONIALS_REORDERED'];

/** The lines that differ, as they were and as they are now. */
export function changes({ action, entityId, oldValue, newValue }) {
  if (NO_DETAILS.includes(action) || entityId === 'websiteClosed') return { was: [], now: [] };
  if (action === 'ORDER_CANCELLED') return { was: [], now: [newValue] };
  const lines = (value) => (action === 'SETTING_UPDATED' ? settingLines(entityId, value) : (value ?? '').split('\n').filter(Boolean));
  const [was, now] = [lines(oldValue), lines(newValue)];
  return {
    was: was.filter((line) => !now.includes(line)).map(readable),
    now: now.filter((line) => !was.includes(line)).map(readable),
  };
}
