import { api } from './api.js';

/** Everything in a list, such as the whole menu, however many pages it takes. */
export async function loadAll(path, options) {
  const all = [];
  let page = 0;
  let totalPages;
  do {
    const data = await api.get(`${path}?size=100&page=${page}`, options);
    all.push(...data.items);
    totalPages = data.totalPages;
    page += 1;
  } while (page < totalPages);
  return all;
}

/** An empty plate stands in for a dish without a photo. */
export const photoOf = ({ imageUrl }) => imageUrl ?? '/images/empty-plate.svg';

/** The dishes that can be ordered come first. Otherwise they keep their order. */
export const soldOutLast = (dishes) => [...dishes.filter((dish) => dish.inStock), ...dishes.filter((dish) => !dish.inStock)];

/** Groups dishes by category, in the order the server sent them. Each group's photo is of a popular dish. */
export function groupByCategory(dishes) {
  const groups = new Map();
  for (const dish of dishes) {
    const { slug, name } = dish.category;
    if (!groups.has(slug)) groups.set(slug, { slug, name, dishes: [] });
    groups.get(slug).dishes.push(dish);
  }
  return [...groups.values()].map((group, index) => ({
    ...group,
    index,
    imageUrl: (group.dishes.find((dish) => dish.popular && dish.imageUrl) ?? group.dishes.find((dish) => dish.imageUrl))?.imageUrl,
  }));
}

/** Whether a dish passes the filters. The words of the search are up to `search.js`. */
export function matches(dish, { diet, maxPrice }) {
  return (
    (!diet || dish.veg === (diet === 'veg')) &&
    (!maxPrice || dish.pricePaise <= maxPrice * 100)
  );
}
