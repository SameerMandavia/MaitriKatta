import { useCallback, useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import PageMeta from '../components/PageMeta.jsx';
import ContactForm from '../components/landing/ContactForm.jsx';
import Hero from '../components/landing/Hero.jsx';
import Location from '../components/landing/Location.jsx';
import Offers from '../components/landing/Offers.jsx';
import OpeningHours from '../components/landing/OpeningHours.jsx';
import PopularDishes from '../components/landing/PopularDishes.jsx';
import RestaurantData from '../components/landing/RestaurantData.jsx';
import Story from '../components/landing/Story.jsx';
import Testimonials from '../components/landing/Testimonials.jsx';

export default function HomePage() {
  const { data, ...popular } = useApi('/api/dishes?popular=true&size=8');
  const dishes = data?.items ?? [];
  const [largeLoaded, setLargeLoaded] = useState(false);
  const onLargeLoaded = useCallback(() => setLargeLoaded(true), []);
  return (
    <>
      <PageMeta description="Order curries, biryani, breads and sweets online. Cooked to order, delivered to your door, and paid for in cash on delivery." />
      <RestaurantData />
      <Hero dishes={dishes} loading={popular.loading} largeLoaded={largeLoaded} onLargeLoaded={onLargeLoaded} />
      <Offers />
      <PopularDishes dishes={dishes} {...popular} showPhotos={largeLoaded} />
      <Story />
      <Testimonials />
      <OpeningHours />
      <Location />
      <ContactForm />
    </>
  );
}
