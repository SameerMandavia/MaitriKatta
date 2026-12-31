import { useSite } from '../../context/SiteContext.jsx';
import { formatDate } from '../../lib/format.js';
import { dayName, DAYS, describeSlots, todayInIndia, upcomingClosedDays } from '../../lib/openingHours.js';
import ErrorNotice from '../ErrorNotice.jsx';
import OpenStatus from '../OpenStatus.jsx';
import Section from './Section.jsx';

export default function OpeningHours() {
  const { settings, error, retry } = useSite();
  const today = todayInIndia();
  const closedDays = settings ? upcomingClosedDays(settings.closedDays) : [];
  return (
    <Section
      id="hours"
      title="Opening hours"
      className="bg-turmeric text-maroon-deep"
      intro={
        <>
          <p><OpenStatus detailed /></p>
          {closedDays.length > 0 && (
            <p className="mt-4">
              Closed on {closedDays.map(({ date, reason }) => formatDate(date) + (reason && ` (${reason})`)).join(', ')}.
            </p>
          )}
        </>
      }
    >
      {error && <ErrorNotice message={error.message} onRetry={retry} />}
      {!settings && !error && <div aria-busy="true" className="h-96 animate-pulse rounded-3xl bg-turmeric-soft" />}
      {settings && (
        <table className="w-full text-left">
          <caption className="sr-only">Opening hours for each day of the week</caption>
          <thead className="sr-only">
            <tr><th scope="col">Day</th><th scope="col">Hours</th></tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day} aria-current={day === today ? 'date' : undefined} className={day === today ? 'bg-white font-bold' : 'border-b border-maroon-deep/20'}>
                <th scope="row" className="rounded-l-2xl py-2.5 pr-4 pl-4 align-top font-[inherit] wrap-anywhere">
                  {dayName(day)}
                  {day === today && <span className="font-normal"> (today)</span>}
                </th>
                <td className="rounded-r-2xl py-2.5 pr-3">{describeSlots(settings.openingHours[day])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}
