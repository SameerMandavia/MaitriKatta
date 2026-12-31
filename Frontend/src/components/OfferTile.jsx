import { formatDate, formatPaise } from '../lib/format.js';

/** An offer as visitors see it. The heading level depends on where it is shown. */
export default function OfferTile({ offer, theme, as: Tag = 'li', heading: Heading = 'h3', children }) {
  return (
    <Tag
      style={{ backgroundColor: theme.bg, color: theme.ink }}
      className="flex min-w-0 flex-[1_1_20rem] flex-col gap-4 overflow-hidden rounded-[2rem] p-6 sm:p-8"
    >
      {offer.imageUrl && <img src={offer.imageUrl} alt="" loading="lazy" className="-mx-8 -mt-8 mb-2 h-48 w-[calc(100%+4rem)] max-w-none object-cover" />}
      {(offer.discountText || offer.pricePaise) && (
        <p className="font-display text-6xl leading-none font-extrabold tracking-tight break-words sm:text-7xl">
          {offer.discountText ?? formatPaise(offer.pricePaise)}
        </p>
      )}
      <div className="mt-auto">
        <Heading className="text-2xl leading-tight font-bold break-words">{offer.title}</Heading>
        <p className="mt-1 max-w-md break-words">{offer.description}</p>
        {offer.endsAt && <p className="mt-3 font-semibold">Until {formatDate(offer.endsAt)}</p>}
      </div>
      {children}
    </Tag>
  );
}
