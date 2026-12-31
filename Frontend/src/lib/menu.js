import { api } from './api.js';

/** The whole menu, however many pages it takes. */
export async function loadMenu(path, options) {
  const dishes = [];
  let page = 0;
  let totalPages;
  do {
    const data = await api.get(`${path}?size=100&page=${page}`, options);
    dishes.push(...data.items);
    totalPages = data.totalPages;
    page += 1;
  } while (page < totalPages);
  return dishes;
}

/** An empty plate stands in for a dish without a photo. */
export const photoOf = ({ imageUrl }) => imageUrl ?? '/images/empty-plate.svg';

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

/** Every word of the search must appear in the name or the description. */
export function matches(dish, { search, diet, maxPrice }) {
  const text = `${dish.name} ${dish.description ?? ''}`.toLowerCase();
  return (
    search.toLowerCase().split(/\s+/).every((word) => text.includes(word)) &&
    (!diet || dish.veg === (diet === 'veg')) &&
    (!maxPrice || dish.pricePaise <= maxPrice * 100)
  );
}
