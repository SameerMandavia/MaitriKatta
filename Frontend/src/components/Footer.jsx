import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { formatPhone } from '../lib/format.js';
import { isShown, whatsappUrl, wordsOf } from '../lib/website.js';
import { Facebook, Instagram, WhatsApp } from './Brands.jsx';
import Logo from './Logo.jsx';
import Wave from './Wave.jsx';

const LINK = 'inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline';

export default function Footer() {
  const { settings } = useSite();
  const socials = [
    ['WhatsApp', settings?.whatsappNumber && whatsappUrl(settings.whatsappNumber), WhatsApp],
    ['Instagram', settings?.instagramUrl, Instagram],
    ['Facebook', settings?.facebookUrl, Facebook],
  ].filter(([, url]) => url);

  return (
    <footer className="mt-12">
      <Wave top className="text-peach" />
      <div className="bg-peach pt-8 pb-[calc(2.5rem+var(--tabs))] text-coal">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
          <div className="max-sm:col-span-2">
            <Logo className="text-orange" />
            {settings?.restaurantAddress && <p className="mt-4 flex max-w-xs gap-2"><MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" /> <span className="min-w-0 whitespace-pre-line">{settings.restaurantAddress}</span></p>}
          </div>
          <nav aria-labelledby="footer-links">
            <h2 id="footer-links" className="mb-2 text-xl font-bold">Quick links</h2>
            <ul>
              <li><Link className={LINK} to="/menu">Menu</Link></li>
              {isShown(settings, 'story') && <li><Link className={LINK} to="/#story">Our story</Link></li>}
              {isShown(settings, 'visit') && <li><Link className={LINK} to="/#visit">Opening hours</Link></li>}
            </ul>
          </nav>
          <div>
            <h2 className="mb-2 text-xl font-bold">Contact</h2>
            <ul>
              {settings?.restaurantPhone && (
                <li><a className={LINK} href={`tel:${settings.restaurantPhone}`}><Phone aria-hidden="true" className="size-5 shrink-0" /> {formatPhone(settings.restaurantPhone)}</a></li>
              )}
              {isShown(settings, 'visit') && <li><Link className={LINK} to="/#contact"><MessageCircle aria-hidden="true" className="size-5 shrink-0" /> Send a message</Link></li>}
              {socials.map(([label, url, Icon]) => (
                <li key={label}><a className={LINK} href={url} target="_blank" rel="noreferrer"><Icon /> {label}</a></li>
              ))}
            </ul>
          </div>
          <nav aria-labelledby="footer-policies" className="max-sm:col-span-2">
            <h2 id="footer-policies" className="mb-2 text-xl font-bold">Policies</h2>
            <ul>
              <li><Link className={LINK} to="/policies/terms">Terms & Conditions</Link></li>
              <li><Link className={LINK} to="/policies/privacy">Privacy Policy</Link></li>
              <li><Link className={LINK} to="/policies/cancellation-refund">Cancellation & Refund Policy</Link></li>
            </ul>
          </nav>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-wrap justify-between gap-x-8 gap-y-1 px-4 text-base text-ink-soft sm:px-6">
          <p>© {new Date().getFullYear()} {wordsOf(settings, 'restaurantName')}</p>
          {settings?.fssaiNumber && <p>FSSAI licence number {settings.fssaiNumber}</p>}
        </div>
      </div>
    </footer>
  );
}
