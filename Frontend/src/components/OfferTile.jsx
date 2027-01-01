import { formatDate, formatPaise } from '../lib/format.js';
import Photo from './Photo.jsx';

/** Up to three plates at the edge of the tile, the first one in front. */
function Plates({ photos }) {
  const [first, ...others] = photos;
  return (
    <div aria-hidden="true" className="absolute top-1/2 -right-14 size-44 -translate-y-1/2 sm:-right-12 sm:size-54">
      {others.slice(0, 2).map((url, i) => (
        <Photo key={url} url={url} sizes="8rem" loading="lazy" className={`plate absolute left-0 size-3/5 -translate-x-1/4 sm:-translate-x-1/3 bg-white ${i ? '-bottom-4' : '-top-4'}`} />
      ))}
      <Photo url={first} sizes="14rem" loading="lazy" className="plate relative size-full bg-white" />
    </div>
  );
}

/** An offer as visitors see it, with its own photo or `photos` of dishes. The heading level depends on where it is shown. */
export default function OfferTile({ offer, theme, photos = [], as: Tag = 'li', heading: Heading = 'h3', children }) {
  const shown = offer.imageUrl ? [offer.imageUrl] : photos;
  return (
    <Tag style={{ backgroundColor: theme.bg, color: theme.ink, '--title': theme.title }} className="relative flex min-w-0 flex-[1_1_18rem] overflow-hidden rounded-[2rem]">
      <div className={`relative z-10 flex min-h-56 min-w-0 flex-1 flex-col items-start p-6 sm:p-8 ${shown.length > 1 ? 'pr-36 sm:pr-56' : shown.length ? 'pr-34 sm:pr-48' : ''}`}>
        {(offer.discountText || offer.pricePaise) && (
          <p className="max-w-full font-display text-5xl text-[color:var(--title,inherit)] leading-none font-extrabold tracking-tight wrap-break-word">
            {offer.discountText ?? formatPaise(offer.pricePaise)}
          </p>
        )}
        <Heading className="mt-2 max-w-full text-2xl leading-tight font-bold wrap-break-word">{offer.title}</Heading>
        <p className="mt-1 max-w-full leading-snug wrap-break-word">{offer.description}</p>
        {offer.endsAt && <p className="mt-2 font-semibold">Until {formatDate(offer.endsAt)}</p>}
        {children}
      </div>
      {shown.length > 0 && <Plates photos={shown} />}
    </Tag>
  );
}
