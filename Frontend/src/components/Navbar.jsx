import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { isStaff } from '../lib/roles.js';
import { isShown } from '../lib/website.js';
import Logo from './Logo.jsx';
import OpenStatus from './OpenStatus.jsx';

const PARTS = [['story', 'Our story'], ['visit', 'Visit us']];
const OWN_LINKS = [['/orders', 'My orders'], ['/profile', 'Profile']];
const ownLinks = (user) => (isStaff(user) ? [['/admin', 'Dashboard']] : user ? OWN_LINKS : []);
const LINK = 'block cursor-pointer rounded-full px-4 py-2 font-display text-button font-bold transition-colors duration-200 hover:bg-white/20';

/** The links are for wide screens. Smaller ones have the `TabBar`. */
export default function Navbar() {
  const { count } = useCart();
  const { user, logOut } = useAuth();
  const { settings } = useSite();
  const parts = PARTS.filter(([id]) => isShown(settings, id)).map(([id, label]) => [`/#${id}`, label]);
  const links = [['/menu', 'Menu'], ...parts, ...ownLinks(user)];
  return (
    <header className="band sticky top-0 z-40">
      <div className="mx-auto flex min-h-(--nav) max-w-7xl items-center gap-2 px-4 py-1 sm:gap-6 sm:px-6">
        <Logo className="text-white" />
        <div className="text-button leading-tight max-[22rem]:hidden">
          <OpenStatus />
        </div>
        <nav aria-label="Main" className="ml-auto max-lg:hidden">
          <ul className="flex items-center">
            {links.map(([to, label]) => <li key={to}><Link to={to} className={LINK}>{label}</Link></li>)}
            {/* Customers log out on their profile page: there is no room for both links */}
            {!user && <li><Link to="/login" className={LINK}>Log in</Link></li>}
            {isStaff(user) && <li><button type="button" onClick={logOut} className={LINK}>Log out</button></li>}
          </ul>
        </nav>
        <Link
          key={count} // restarts the bump whenever the count changes
          to="/cart"
          data-cart
          aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
          className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-(--button) px-3 sm:px-4 font-display text-button font-bold text-(--button-ink) transition-colors duration-500 max-lg:ml-auto ${count ? 'bump' : ''}`}
        >
          <ShoppingBag aria-hidden="true" className="size-5" />
          <span aria-hidden="true">{count}</span>
        </Link>
      </div>
    </header>
  );
}
