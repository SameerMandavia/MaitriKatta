import { MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../../context/SiteContext.jsx';
import { formatDate, formatPhone } from '../../lib/format.js';
import { dayName, DAYS, describeSlots, groupDays, todayInIndia, upcomingClosedDays } from '../../lib/openingHours.js';
import { whatsappUrl } from '../../lib/website.js';
import { WhatsApp } from '../Brands.jsx';
import { buttonClass } from '../ButtonLink.jsx';
import ErrorNotice from '../ErrorNotice.jsx';
import OpenStatus from '../OpenStatus.jsx';
import ContactForm from './ContactForm.jsx';
import Section from './Section.jsx';

function directionsUrl({ restaurantLatitude, restaurantLongitude, restaurantAddress }) {
  const destination = restaurantLatitude ? `${restaurantLatitude},${restaurantLongitude}` : restaurantAddress;
  return destination && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

function daysText(first, last) {
  if (first === last) return dayName(first);
  return first === DAYS[0] && last === DAYS.at(-1) ? 'Every day' : `${dayName(first)} to ${dayName(last)}`;
}

function Hours({ settings }) {
  const today = DAYS.indexOf(todayInIndia());
  const closedDays = upcomingClosedDays(settings.closedDays);
  return (
    <>
      <table className="-mx-3 mt-3 text-left">
        <caption className="sr-only">Opening hours for each day of the week</caption>
        <thead className="sr-only"><tr><th scope="col">Day</th><th scope="col">Hours</th></tr></thead>
        <tbody>
          {groupDays(settings.openingHours).map(([first, last, slots]) => {
            const isToday = DAYS.indexOf(first) <= today && today <= DAYS.indexOf(last);
            return (
              <tr key={first} className={`align-top ${isToday ? 'bg-peach' : ''}`}>
                <th scope="row" className="rounded-l-xl py-1.5 pr-5 pl-3 font-semibold">{daysText(first, last)}{isToday && first !== last && <span className="sr-only"> (includes today)</span>}</th>
                <td className="rounded-r-xl py-1.5 pr-3">{describeSlots(slots)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {closedDays.length > 0 && (
        <p className="mt-3 font-semibold">
          Closed on {closedDays.map(({ date, reason }) => formatDate(date) + (reason && ` (${reason})`)).join(', ')}.
        </p>
      )}
    </>
  );
}

function PlaceholderMap() {
  return (
    // Until a real map is chosen
    <div role="img" aria-label="Map placeholder" className="relative min-h-64 flex-[1_1_22rem] bg-peach">
      <svg aria-hidden="true" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <path d="M-20 90L640 40M-20 260L640 210M120-20L170 400M420-20L390 400" stroke="#fff" strokeWidth="26" />
        <path d="M-20 180L640 120M270-20L290 400" stroke="#fff" strokeWidth="12" />
        <path d="M440 240h130v90H440z" className="fill-leaf" opacity=".3" />
      </svg>
      <MapPin aria-hidden="true" className="absolute top-1/2 left-1/2 size-14 -translate-x-1/2 -translate-y-full fill-chilli text-white" />
    </div>
  );
}

/** Opening hours, address and the contact form. Links to `/#contact` open the form. */
export default function Visit() {
  const { settings, error, retry } = useSite();
  const { hash, key } = useLocation();
  const [writing, setWriting] = useState(false);
  const formRef = useRef(null);
  const focusForm = useRef(false);
  const [seen, setSeen] = useState(null);
  if (hash === '#contact' && seen !== key) {
    setSeen(key);
    setWriting(true);
  }
  useEffect(() => {
    if (writing && focusForm.current) formRef.current.querySelector('input')?.focus();
    focusForm.current = false;
  }, [writing]);
  const directions = settings && directionsUrl(settings);

  return (
    <Section id="visit">
      {error && <ErrorNotice message={error.message} onRetry={retry} />}
      {!settings && !error && <div aria-busy="true" className="h-96 animate-pulse rounded-[2rem] bg-peach" />}
      <div className={`overflow-hidden rounded-[2rem] border border-coal/15 bg-white ${settings || error ? '' : 'hidden'} ${error ? 'mt-5' : ''}`}>
        <div className="flex flex-wrap">
          <div className="min-w-0 flex-[1_1_22rem] p-6 sm:p-9">
            {settings && (
              <>
                <p className="font-display text-2xl leading-tight font-extrabold"><OpenStatus detailed /></p>
                <Hours settings={settings} />
                <address className="mt-5 grid justify-items-start gap-2 text-xl not-italic">
                  <p className="flex gap-3"><MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" /> <span className="min-w-0 whitespace-pre-line">{settings.restaurantAddress || 'Our address will be here soon.'}</span></p>
                  {settings.restaurantPhone && (
                    <a href={`tel:${settings.restaurantPhone}`} className="inline-flex min-h-11 items-center gap-3 font-bold underline-offset-4 hover:underline">
                      <Phone aria-hidden="true" className="size-5 shrink-0" />
                      {formatPhone(settings.restaurantPhone)}
                    </a>
                  )}
                </address>
              </>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {directions && (
                <a href={directions} target="_blank" rel="noreferrer" className={buttonClass()}>
                  <Navigation aria-hidden="true" className="size-5" /> Get directions
                </a>
              )}
              {settings?.whatsappNumber && (
                <a href={whatsappUrl(settings.whatsappNumber)} target="_blank" rel="noreferrer" className={buttonClass('outline')}><WhatsApp /> WhatsApp</a>
              )}
              <button
                type="button"
                aria-expanded={writing}
                aria-controls="contact"
                onClick={() => {
                  focusForm.current = !writing;
                  setWriting(!writing);
                }}
                className={`${buttonClass('outline')} cursor-pointer`}
              >
                <MessageCircle aria-hidden="true" className="size-5 shrink-0" /> Write to us
              </button>
            </div>
          </div>
          {settings && <PlaceholderMap />}
        </div>
        <div id="contact" ref={formRef} className={writing ? 'border-t border-coal/15 bg-cream p-6 sm:p-9' : ''}>
          {writing && <ContactForm />}
        </div>
      </div>
    </Section>
  );
}
