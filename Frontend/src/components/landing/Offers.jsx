import { useApi } from '../../hooks/useApi.js';
import { dishTheme } from '../../lib/dishThemes.js';
import { offerDish } from '../../lib/offerDish.js';
import ButtonLink from '../ButtonLink.jsx';
import OfferTile from '../OfferTile.jsx';
import Section from './Section.jsx';

/** Left out completely when no offer is running or the list cannot be loaded. */
export default function Offers({ dishes }) {
  const { data } = useApi('/api/offers');
  if (!data?.items.length) return null;
  const withPhoto = dishes.filter((dish) => dish.imageUrl);
  return (
    <Section id="offers" title="Special offers">
      <ul className="flex flex-wrap gap-4 sm:gap-5">
        {data.items.map((offer, i) => {
          const dish = offerDish(offer, withPhoto);
          return (
            // Starts with colours the first dish on the wheel does not use. Offers about no dish of ours show a few plates.
            <OfferTile key={offer.id} offer={offer} theme={dishTheme(i + 2)} photos={(dish ? [dish] : withPhoto.slice(0, 3)).map(({ imageUrl }) => imageUrl)}>
              <ButtonLink to={dish?.category ? `/menu?category=${dish.category.slug}` : '/menu'} variant="light" className="mt-4 whitespace-nowrap">See the menu</ButtonLink>
            </OfferTile>
          );
        })}
      </ul>
    </Section>
  );
}
