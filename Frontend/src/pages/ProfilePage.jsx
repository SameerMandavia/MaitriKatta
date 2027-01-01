import { MapPin, MessageCircle, Pencil, Phone, ReceiptText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta.jsx';
import Account from '../components/profile/Account.jsx';
import Addresses from '../components/profile/Addresses.jsx';
import LastOrder from '../components/profile/LastOrder.jsx';
import { CARD, OUTLINE, Round } from '../components/profile/parts.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { formatPhone } from '../lib/format.js';
import { isFinished } from '../lib/tracking.js';
import { isShown } from '../lib/website.js';

const TILE = 'flex h-full items-center gap-3.5 rounded-3xl px-2 py-4 hover:bg-peach max-sm:flex-col max-sm:gap-1.5 max-sm:text-center sm:px-5';

const allFinished = (data) => data.items.every(isFinished);
const many = (count, one, more) => `${count} ${count === 1 ? one : more}`;

/** The first letters of the first and the last name. */
function initials(name) {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 && words.at(-1)].filter(Boolean).map((word) => [...word][0].toUpperCase()).join('');
}

const TileText = ({ icon, title, text }) => (
  <>
    <Round icon={icon} />
    <span className="min-w-0">
      <span className="block font-display leading-tight font-bold sm:text-xl">{title}</span>
      <span className="block leading-snug text-ink-soft max-sm:hidden">{text}</span>
    </span>
  </>
);

function Tiles({ orders, addresses }) {
  const { settings } = useSite();
  const first = addresses?.find(({ preferred }) => preferred);
  const canWrite = settings && isShown(settings, 'visit');
  return (
    <ul className={`relative z-10 -mt-12 grid auto-cols-fr grid-flow-col divide-x divide-coal/12 shadow-soft ${CARD}`}>
      <li><Link to="/orders" className={TILE}><TileText icon={ReceiptText} title={orders ? many(orders, 'order', 'orders') : 'My orders'} text={orders === 0 ? 'None yet' : 'See them all'} /></Link></li>
      <li>
        <Link to="#addresses" className={TILE}>
          <TileText icon={MapPin} title={addresses?.length ? many(addresses.length, 'address', 'addresses') : 'Addresses'} text={first ? `${first.label ?? first.address.line1} is used first` : 'Save one for checkout'} />
        </Link>
      </li>
      {canWrite && <li><Link to="/#contact" className={TILE}><TileText icon={MessageCircle} title="Help" text="Send us a message" /></Link></li>}
      {settings && !canWrite && settings.restaurantPhone && <li><a href={`tel:${settings.restaurantPhone}`} className={TILE}><TileText icon={Phone} title="Help" text="Call us" /></a></li>}
    </ul>
  );
}

export default function ProfilePage() {
  const { user, sessionEnded } = useAuth();
  const orders = useLive('/api/orders?page=0&size=1', allFinished);
  const { data, error, loading, retry } = useApi('/api/account/addresses');
  const [changed, setChanged] = useState(null);
  const [open, setOpen] = useState(null);
  const addresses = changed ?? data;
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);

  return (
    <>
      <PageMeta title="Profile" description="Your last order, saved addresses and details." hidden />
      <header className="band">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 pt-3 pb-18 sm:gap-5 sm:px-6 lg:pt-6 lg:pb-20">
          <span aria-hidden="true" className="grid size-17 shrink-0 place-items-center rounded-full bg-white font-display text-3xl leading-none font-extrabold text-orange sm:size-20">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 text-[min(2.125rem,10vw)] leading-none font-extrabold tracking-tight wrap-break-word sm:text-5xl">{user.name}</h1>
            <p className="mt-1 text-button leading-tight font-bold sm:text-xl">{formatPhone(user.phone ?? '')}</p>
          </div>
          <button type="button" onClick={() => setOpen('details')} className={`${OUTLINE} max-lg:hidden`}><Pencil aria-hidden="true" className="size-5 shrink-0" /> Edit</button>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-5 px-4 pb-6 text-coal sm:px-6 lg:pb-10">
        <Tiles orders={orders.data?.totalItems} addresses={addresses} />
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-1 gap-5">
            <LastOrder orders={orders} />
            <Addresses list={addresses} error={error} loading={loading} retry={retry} onChange={setChanged} />
          </div>
          <Account open={open} setOpen={setOpen} />
        </div>
      </div>
    </>
  );
}
