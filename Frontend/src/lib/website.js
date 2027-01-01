/** The words that came with the website. Settings replace them; these only show when the settings cannot be loaded. */
const DEFAULTS = {
  restaurantName: 'Maitri Katta',
  marathiName: 'मैत्री कट्टा',
  tagline: 'Hot Indian food, delivered to your door',
  categoriesTitle: 'What are you hungry for?',
  popularTitle: 'Popular right now',
  offersTitle: 'Special offers',
  testimonialsTitle: 'What people say',
  visitTitle: 'Visit us',
  trackingPlaced: 'We have your order',
  trackingPreparing: 'Your food is being cooked',
  trackingOutForDelivery: 'On its way to you',
  trackingDelivered: 'Enjoy your food',
  trackingThanks: 'Thank you for ordering from us.',
  shareTitle: 'Indian food, delivered',
  shareText: 'Order curries, biryani, breads and sweets online. Cooked to order, delivered to your door, and paid for in cash on delivery.',
};

/** A text that staff can change. It may be empty when staff emptied it. */
export const wordsOf = (settings, name) => settings?.[name] ?? DEFAULTS[name];

/** The parts of the homepage below the turntable, in their first order. The server has the same list. */
const PARTS = ['facts', 'categories', 'popular', 'offers', 'story', 'testimonials', 'visit'];

/** Every part as `{ id, shown }`, in the order of the staff. Parts that the server does not know yet come last. */
export function homeParts(settings) {
  const known = (settings?.homeSections ?? []).filter(({ id }) => PARTS.includes(id));
  return [...known, ...PARTS.filter((id) => !known.some((part) => part.id === id)).map((id) => ({ id, shown: true }))];
}

export const isShown = (settings, id) => homeParts(settings).find((part) => part.id === id).shown;

/** Opens a chat with the restaurant, with `text` already typed. */
export const whatsappUrl = (number, text) => `https://wa.me/${number.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
