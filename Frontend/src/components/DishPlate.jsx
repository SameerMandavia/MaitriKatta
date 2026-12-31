import { createContext, useContext } from 'react';
import { useApi } from '../hooks/useApi.js';
import { loadMenu } from '../lib/menu.js';
import Photo from './Photo.jsx';

const DishPhotos = createContext(new Map());

/** Orders do not carry photos, so they come from the menu. */
export function DishPhotosProvider({ children }) {
  const { data } = useApi('/api/dishes', loadMenu);
  return <DishPhotos value={new Map(data?.map((dish) => [dish.id, dish.imageUrl]))}>{children}</DishPhotos>;
}

/** A dish on a plate. Dishes that left the menu, or have no photo, show their first letter. */
export function DishPlate({ dish, className = '' }) {
  const photo = useContext(DishPhotos).get(dish.dishId);
  const look = `plate shrink-0 border-[3px]! bg-white ${className}`;
  return photo ? (
    <Photo url={photo} sizes="8rem" className={look} />
  ) : (
    <span aria-hidden="true" className={`${look} grid place-items-center bg-turmeric-soft! font-display text-2xl font-extrabold text-maroon-deep`}>
      {dish.name[0]}
    </span>
  );
}

/** The dishes of an order as overlapping plates. */
export function PlateStack({ items, most = 3, className = 'size-12' }) {
  return (
    <span className="flex items-center -space-x-4">
      {items.slice(0, most).map((dish) => <DishPlate key={dish.dishId} dish={dish} className={className} />)}
      {items.length > most && <span className="pl-6 font-display font-bold">+{items.length - most}</span>}
    </span>
  );
}
