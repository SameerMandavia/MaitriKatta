import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { formatPhone } from '../lib/format.js';
import Logo from './Logo.jsx';

const LINK = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline';

export default function Footer() {
  const { settings } = useSite();
  const socials = [
    ['Instagram', settings?.instagramUrl],
    ['Facebook', settings?.facebookUrl],
  ].filter(([, url]) => url);

  return (
    <footer className="mt-12 rounded-t-[50%_3.5rem] bg-maroon-deep pt-28 pb-10 text-cream">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
        <div className="max-sm:col-span-2">
          <Logo className="text-turmeric" />
          {settings?.restaurantAddress && <p className="mt-4 max-w-xs whitespace-pre-line">{settings.restaurantAddress}</p>}
        </div>
        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className="mb-2 text-xl font-bold text-turmeric">Quick links</h2>
          <ul>
            <li><Link className={LINK} to="/menu">Menu</Link></li>
            <li><Link className={LINK} to="/#story">Our story</Link></li>
            <li><Link className={LINK} to="/#hours">Opening hours</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="mb-2 text-xl font-bold text-turmeric">Contact</h2>
          <ul>
            {settings?.restaurantPhone && (
              <li><a className={LINK} href={`tel:${settings.restaurantPhone}`}>{formatPhone(settings.restaurantPhone)}</a></li>
            )}
            <li><Link className={LINK} to="/#contact">Send a message</Link></li>
            {socials.map(([label, url]) => (
              <li key={label}><a className={LINK} href={url} target="_blank" rel="noreferrer">{label}</a></li>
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
