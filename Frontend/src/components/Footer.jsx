import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { formatPhone } from '../lib/format.js';
import Logo from './Logo.jsx';

const LINK = 'inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline';

// Lucide has no pictures of brands, so these two are drawn here in its style
const Brand = ({ children }) => <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0">{children}</svg>;
const INSTAGRAM = <Brand><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></Brand>;
const FACEBOOK = <Brand><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></Brand>;

export default function Footer() {
  const { settings } = useSite();
  const socials = [
    ['Instagram', settings?.instagramUrl, INSTAGRAM],
    ['Facebook', settings?.facebookUrl, FACEBOOK],
  ].filter(([, url]) => url);

  return (
    <footer className="mt-12 rounded-t-[50%_3.5rem] bg-maroon-deep pt-28 pb-10 text-cream">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
        <div className="max-sm:col-span-2">
          <Logo className="text-turmeric" />
          {settings?.restaurantAddress && <p className="mt-4 flex max-w-xs gap-2"><MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" /> <span className="min-w-0 whitespace-pre-line">{settings.restaurantAddress}</span></p>}
        </div>
        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className="mb-2 text-xl font-bold text-turmeric">Quick links</h2>
          <ul>
            <li><Link className={LINK} to="/menu">Menu</Link></li>
            <li><Link className={LINK} to="/#story">Our story</Link></li>
            <li><Link className={LINK} to="/#visit">Opening hours</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="mb-2 text-xl font-bold text-turmeric">Contact</h2>
          <ul>
            {settings?.restaurantPhone && (
              <li><a className={LINK} href={`tel:${settings.restaurantPhone}`}><Phone aria-hidden="true" className="size-5 shrink-0" /> {formatPhone(settings.restaurantPhone)}</a></li>
            )}
            <li><Link className={LINK} to="/#contact"><MessageCircle aria-hidden="true" className="size-5 shrink-0" /> Send a message</Link></li>
            {socials.map(([label, url, icon]) => (
              <li key={label}><a className={LINK} href={url} target="_blank" rel="noreferrer">{icon} {label}</a></li>
            ))}
          </ul>
        </div>
        <nav aria-labelledby="footer-policies" className="max-sm:col-span-2">
          <h2 id="footer-policies" className="mb-2 text-xl font-bold text-turmeric">Policies</h2>
          <ul>
            <li><Link className={LINK} to="/policies/terms">Terms & Conditions</Link></li>
            <li><Link className={LINK} to="/policies/privacy">Privacy Policy</Link></li>
            <li><Link className={LINK} to="/policies/cancellation-refund">Cancellation & Refund Policy</Link></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap justify-between gap-x-8 gap-y-1 px-4 text-base text-cream/85 sm:px-6">
        <p>© {new Date().getFullYear()} {settings?.restaurantName ?? 'Maitri Katta'}</p>
        {settings?.fssaiNumber && <p>FSSAI licence number {settings.fssaiNumber}</p>}
      </div>
    </footer>
  );
}
