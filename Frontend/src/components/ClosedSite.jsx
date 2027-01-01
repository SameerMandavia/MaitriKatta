import { Phone, ReceiptText } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';
import { whatsappUrl } from '../lib/website.js';
import { WhatsApp } from './Brands.jsx';
import ButtonLink, { buttonClass } from './ButtonLink.jsx';
import Logo from './Logo.jsx';
import PageMeta from './PageMeta.jsx';
import PlatePage from './PlatePage.jsx';

/** All that customers see while staff have closed the website. Those who already ordered can still follow it. */
export default function ClosedSite() {
  const { settings } = useSite();
  return (
    <div className="flex min-h-dvh flex-col">
      <PageMeta title="Back soon" description="We will be back soon." />
      <header className="band"><div className="mx-auto max-w-7xl px-4 py-2 sm:px-6"><Logo className="text-white" /></div></header>
      <main className="grid flex-1">
        <PlatePage className="" title="We will be back soon" text={settings?.websiteClosedText}>
          <ButtonLink to="/orders"><ReceiptText aria-hidden="true" className="size-5 shrink-0" /> My orders</ButtonLink>
          {settings?.restaurantPhone && <a href={`tel:${settings.restaurantPhone}`} className={buttonClass('outline')}><Phone aria-hidden="true" className="size-5 shrink-0" /> Call us</a>}
          {settings?.whatsappNumber && <a href={whatsappUrl(settings.whatsappNumber)} target="_blank" rel="noreferrer" className={buttonClass('outline')}><WhatsApp /> WhatsApp</a>}
        </PlatePage>
      </main>
    </div>
  );
}
