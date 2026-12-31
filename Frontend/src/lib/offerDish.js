const words = (text) => text.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
const singular = (word) => word.replace(/s$/, '');

/** The dish that an offer names, so that its photo can be shown. "Family biryani night" is about Chicken Biryani. */
export function offerDish({ title, description }, dishes) {
  const said = new Set(words(`${title} ${description}`).map(singular));
  return dishes.find(({ name }) => words(name).some((word) => said.has(singular(word))));
}
