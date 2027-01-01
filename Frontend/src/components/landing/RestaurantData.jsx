import { useSite } from '../../context/SiteContext.jsx';
import { DAYS, dayName, upcomingClosedDays } from '../../lib/openingHours.js';
import { SITE_URL } from '../../lib/siteUrl.js';

/** What search engines read about the restaurant, in the words of schema.org. Unknown facts are left out. */
export function restaurantData(settings, siteUrl) {
  const hours = DAYS.flatMap((day) =>
    settings.openingHours[day].map(({ open, close }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${dayName(day)}`,
      opens: open,
      closes: close,
    })));
  // The same time for opening and closing means closed all day
  const closed = upcomingClosedDays(settings.closedDays).map(({ date }) => ({
    '@type': 'OpeningHoursSpecification', validFrom: date, validThrough: date, opens: '00:00', closes: '00:00',
  }));
  const { restaurantLatitude: latitude, restaurantLongitude: longitude } = settings;
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: settings.restaurantName,
    servesCuisine: 'Indian',
    currenciesAccepted: 'INR',
    paymentAccepted: 'Cash',
    openingHoursSpecification: hours,
    ...(closed.length > 0 && { specialOpeningHoursSpecification: closed }),
    ...(settings.restaurantAddress && { address: { '@type': 'PostalAddress', streetAddress: settings.restaurantAddress.replace(/\s*\n\s*/g, ', '), addressCountry: 'IN' } }),
    ...(settings.restaurantPhone && { telephone: settings.restaurantPhone }),
    ...(latitude != null && longitude != null && { geo: { '@type': 'GeoCoordinates', latitude, longitude } }),
    ...(siteUrl && { url: `${siteUrl}/`, menu: `${siteUrl}/menu`, image: settings.shareImageUrl ?? `${siteUrl}/images/share.jpg` }),
    sameAs: [settings.instagramUrl, settings.facebookUrl].filter(Boolean),
  };
}

export default function RestaurantData() {
  const { settings } = useSite();
  if (!settings) return null;
  // A "<" could end the script early, so it is written as an escape
  const json = JSON.stringify(restaurantData(settings, SITE_URL)).replaceAll('<', '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
