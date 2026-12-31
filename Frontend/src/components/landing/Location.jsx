import { MapPin, Navigation, Phone } from 'lucide-react';
import { useSite } from '../../context/SiteContext.jsx';
import { formatPhone } from '../../lib/format.js';
import { buttonClass } from '../ButtonLink.jsx';
import Section from './Section.jsx';

function directionsUrl({ restaurantLatitude, restaurantLongitude, restaurantAddress }) {
  const destination = restaurantLatitude ? `${restaurantLatitude},${restaurantLongitude}` : restaurantAddress;
  return destination && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export default function Location() {
  const { settings } = useSite();
  if (!settings) return null; // OpeningHours, just above, already reports loading problems
  const directions = directionsUrl(settings);
  return (
    <Section id="location" title="Find us" className="text-maroon-deep">
      <div className="grid overflow-hidden rounded-[2rem] bg-leaf text-cream md:grid-cols-2">
        <div className="p-6 sm:p-10">
          <address className="space-y-4 text-xl not-italic">
            <p className="flex gap-2"><MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" /> <span className="min-w-0 whitespace-pre-line">{settings.restaurantAddress || 'Our address will be here soon.'}</span></p>
            {settings.restaurantPhone && (
              <p>
                <a href={`tel:${settings.restaurantPhone}`} className="inline-flex items-center gap-2 py-1 font-bold underline-offset-4 hover:underline">
                  <Phone aria-hidden="true" className="size-5" />
                  {formatPhone(settings.restaurantPhone)}
                </a>
              </p>
            )}
          </address>
          {directions && (
            <a href={directions} target="_blank" rel="noreferrer" className={`${buttonClass()} mt-6 bg-cream! text-leaf! hover:bg-white!`}>
              <Navigation aria-hidden="true" className="size-5 shrink-0" />
              Get directions
            </a>
          )}
        </div>
        {/* Placeholder until a real map is chosen */}
        <div role="img" aria-label="Map placeholder" className="relative min-h-64 bg-turmeric-soft">
          <svg aria-hidden="true" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
            <path d="M-20 90L640 40M-20 260L640 210M120-20L170 400M420-20L390 400" stroke="#fff" strokeWidth="26" />
            <path d="M-20 180L640 120M270-20L290 400" stroke="#fff" strokeWidth="12" />
            <path d="M440 240h130v90H440z" className="fill-leaf" opacity=".3" />
          </svg>
          <MapPin aria-hidden="true" className="absolute top-1/2 left-1/2 size-14 -translate-x-1/2 -translate-y-full fill-chilli text-white" />
        </div>
      </div>
    </Section>
  );
}
