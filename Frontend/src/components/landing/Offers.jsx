import { useApi } from '../../hooks/useApi.js';
import { dishTheme } from '../../lib/dishThemes.js';
import OfferTile from '../OfferTile.jsx';
import Section from './Section.jsx';

/** Left out completely when no offer is running or the list cannot be loaded. */
export default function Offers() {
  const { data } = useApi('/api/offers');
  if (!data?.items.length) return null;
  return (
    <Section id="offers" title="Special offers" className="text-maroon-deep">
      <ul className="flex flex-wrap gap-5">
        {/* Starts with colours the first dish on the wheel does not use */}
        {data.items.map((offer, i) => <OfferTile key={offer.id} offer={offer} theme={dishTheme(i + 2)} />)}
      </ul>
    </Section>
  );
}
