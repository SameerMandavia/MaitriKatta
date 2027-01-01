import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useOutletContext } from 'react-router-dom';
import { WhatsApp } from '../components/Brands.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { homeParts, isShown, whatsappUrl, wordsOf } from '../lib/website.js';
import { useApi } from '../hooks/useApi.js';
import { soldOutLast } from '../lib/menu.js';
import PageMeta from '../components/PageMeta.jsx';
import Sky from '../components/looks/Sky.jsx';
import Wave from '../components/Wave.jsx';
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
  const { settings, error } = useSite();
  const { hash } = useLocation();
  const look = useOutletContext(); // at a festival
  const [still, setStill] = useState(false);
  const { data, ...popular } = useApi('/api/dishes?popular=true&size=8');
  const dishes = soldOutLast(data?.items ?? []);
  const [largeLoaded, setLargeLoaded] = useState(false);
  const onLargeLoaded = useCallback(() => setLargeLoaded(true), []);
  // Which parts there are is not known before the settings are
  const ready = Boolean(settings || error);
  const waited = useRef(!ready);
  useEffect(() => {
    if (ready && waited.current && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [ready, hash]);
  // The facts are not among these, as they always lie on the turntable
  const parts = {
    categories: <Categories ready={largeLoaded} />,
    popular: <PopularDishes dishes={dishes} {...popular} showPhotos={largeLoaded} />,
    offers: <Offers dishes={dishes} />,
    story: <Story />,
    testimonials: <Testimonials />,
    visit: <Visit />,
  };
  return (
    <>
      <PageMeta description={wordsOf(settings, 'shareText')} />
      <RestaurantData />
      <div className="relative">
        {look && <Sky look={look} still={still} />}
        <Hero dishes={dishes.filter((dish) => dish.inStock)} loading={popular.loading} largeLoaded={largeLoaded} onLargeLoaded={onLargeLoaded} look={look} still={still} onStill={setStill} />
        {isShown(settings, 'facts') && <Facts />}
      </div>
      {look ? <div className="h-4 sm:h-8" /> : <Wave className="text-orange" />}
      {ready ? homeParts(settings).map(({ id, shown }) => shown && <Fragment key={id}>{parts[id]}</Fragment>) : <div className="h-screen" />}
      {settings?.whatsappNumber && (
        <a href={whatsappUrl(settings.whatsappNumber)} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp" className="fixed right-4 bottom-[calc(var(--tabs)+0.75rem)] z-30 grid size-14 place-items-center rounded-full bg-leaf text-white shadow-soft transition-transform duration-200 hover:scale-105 lg:right-6 lg:bottom-6">
          <WhatsApp className="size-7" />
        </a>
      )}
    </>
  );
}
