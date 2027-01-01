const MOST = 6;

/** What goes well with the cart: first a dish from each category it lacks, then other popular dishes. */
export function suggest(dishes, quantities) {
  const free = dishes.filter((dish) => dish.inStock && !quantities[dish.id]).sort((a, b) => Boolean(b.popular) - Boolean(a.popular));
  const had = new Set(dishes.filter((dish) => quantities[dish.id]).map((dish) => dish.category.slug));
  const first = free.filter(({ category: { slug } }) => !had.has(slug) && had.add(slug));
  return [...first, ...free.filter((dish) => dish.popular && !first.includes(dish))].slice(0, MOST);
}
