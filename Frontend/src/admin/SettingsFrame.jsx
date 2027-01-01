import { Bike, Clock, FileText, Globe, History, Save, Store, TriangleAlert, Users } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { CARD, SAVE } from './buttons.js';
import OneThing from './OneThing.jsx';
import { Failure } from './parts.jsx';
import Top from './Top.jsx';

const PAGES = [['hours', 'Opening hours', Clock], ['delivery', 'Delivery and orders', Bike], ['restaurant', 'Restaurant', Store], ['website', 'Website', Globe], ['policies', 'Policy pages', FileText], ['staff', 'Staff', Users], ['activity', 'Activity log', History], ['problems', 'Problems', TriangleAlert]];

/** A settings page, with the list of all of them at its side. Small screens choose from a dropdown. */
export function SettingsFrame({ title, text, children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const here = PAGES.find(([path]) => pathname.startsWith(`/admin/settings/${path}`))?.[0];
  return (
    <Top title={title} text={text}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="lg:hidden">
          <Field label="Settings for" as={Dropdown} options={PAGES.map(([path, label]) => [path, label])} value={here} onChange={(event) => navigate(`/admin/settings/${event.target.value}`)} />
        </div>
        <nav aria-label="Settings" className={`${CARD} sticky top-4 p-2 max-lg:hidden`}>
          <ul className="grid gap-1">
            {PAGES.map(([path, label, Icon]) => (
              <li key={path}>
                <NavLink to={`/admin/settings/${path}`} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 font-display leading-tight font-semibold hover:bg-linen aria-[current=page]:bg-peach aria-[current=page]:font-bold">
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </Top>
  );
}

/** A white panel with some of the settings. */
export const Panel = ({ title, children }) => (
  <section aria-label={title} className={`${CARD} p-5 sm:p-6`}>
    <h2 className="mb-4 text-2xl leading-tight font-extrabold">{title}</h2>
    {children}
  </section>
);

/** Loads the settings for `Form`, which edits some of them. */
export const SettingsPage = ({ title, text, form: Form }) => (
  <>
    <PageMeta title={title} description="Restaurant settings." />
    <SettingsFrame title={title} text={text}>
      <OneThing inside path="/api/settings">{(settings) => <Form settings={settings} />}</OneThing>
    </SettingsFrame>
  </>
);

/** Stays in sight while there is something to save. */
export function SaveBar({ dirty, busy, saved, failure }) {
  return (
    <div className={`${dirty ? 'sticky bottom-22 z-10 xl:bottom-4 shadow-soft' : ''} mt-5 flex w-fit max-w-full flex-wrap items-center gap-x-5 gap-y-2 rounded-[2rem] bg-peach p-3 sm:pr-6`}>
      <button type="submit" aria-disabled={busy} className={SAVE}><Save aria-hidden="true" className="size-5 shrink-0" /> {busy ? 'Saving…' : 'Save changes'}</button>
      <p role="status" className="font-semibold">{dirty ? 'Not saved yet' : saved && 'Saved. Customers see it now.'}</p>
      <Failure>{failure}</Failure>
    </div>
  );
}
