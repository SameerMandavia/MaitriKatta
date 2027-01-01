import { useCallback, useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { soldOutLast } from '../lib/menu.js';
import PageMeta from '../components/PageMeta.jsx';
import Categories from '../components/landing/Categories.jsx';
import Facts from '../components/landing/Facts.jsx';
import Hero from '../components/landing/Hero.jsx';
import Offers from '../components/landing/Offers.jsx';
import PopularDishes from '../components/landing/PopularDishes.jsx';
import RestaurantData from '../components/landing/RestaurantData.jsx';
import Story from '../components/landing/Story.jsx';
import Testimonials from '../components/landing/Testimonials.jsx';
import Visit from '../components/landing/Visit.jsx';

export default function HomePage() {
  const { data, ...popular } = useApi('/api/dishes?popular=true&size=8');
  const dishes = soldOutLast(data?.items ?? []);
  const [largeLoaded, setLargeLoaded] = useState(false);
  const onLargeLoaded = useCallback(() => setLargeLoaded(true), []);
  return (
    <>
      <PageMeta description="Order curries, biryani, breads and sweets online. Cooked to order, delivered to your door, and paid for in cash on delivery." />
      <RestaurantData />
      <Hero dishes={dishes.filter((dish) => dish.inStock)} loading={popular.loading} largeLoaded={largeLoaded} onLargeLoaded={onLargeLoaded} />
      <Facts />
      <Categories ready={largeLoaded} />
      <PopularDishes dishes={dishes} {...popular} showPhotos={largeLoaded} />
      <Offers dishes={dishes} />
      <Story />
      <Testimonials />
      <Visit />
    </>
  );
}
