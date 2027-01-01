import { Banknote, Bike, Clock } from 'lucide-react';
import { useSite } from '../../context/SiteContext.jsx';

/** What a visitor wants to know before ordering. It lies over the lower end of the turntable, which goes on behind it. */
export default function Facts() {
  const { settings } = useSite();
  const facts = [
    { icon: Clock, title: settings ? `About ${settings.estimatedDeliveryMinutes} min` : 'Quick delivery', text: 'Cooked fresh' },
    settings?.freeDeliveryRadiusKm !== 0 && { icon: Bike, title: 'Free delivery', text: settings ? `Within ${settings.freeDeliveryRadiusKm} km` : 'Close to us' },
    { icon: Banknote, title: 'Pay in cash', text: 'On delivery' },
  ].filter(Boolean);
  return (
    <section aria-label="Good to know" className="bg-orange text-coal group-data-look/site:bg-transparent">
      <div className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6">
        <ul className="glass -mt-10 flex rounded-3xl border border-white/80 px-2 py-4 shadow-soft sm:px-7">
          {facts.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-1 items-center gap-3 px-1 max-md:flex-col max-md:gap-1.5 max-md:text-center">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/70 lg:size-12"><Icon aria-hidden="true" className="size-6" /></span>
              <span className="leading-tight">
                <strong className="block font-display text-base leading-tight font-bold sm:text-xl">{title}</strong>
                <span className="text-sm text-ink-soft sm:text-base">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
