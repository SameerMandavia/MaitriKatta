import { Bike, Clock, FileText, History, Save, Store, TriangleAlert, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import PageMeta from '../components/PageMeta.jsx';
import { Band } from './Band.jsx';
import { SAVE } from './buttons.js';
import OneThing from './OneThing.jsx';
import { Failure, Title } from './parts.jsx';

const TABS = [['hours', 'Opening hours', Clock], ['delivery', 'Delivery and orders', Bike], ['restaurant', 'Restaurant', Store], ['policies', 'Policy pages', FileText], ['staff', 'Staff', Users], ['activity', 'Activity log', History], ['problems', 'Problems', TriangleAlert]];

/** The top of every settings page. */
export function SettingsBand({ title, theme, children }) {
  return (
    <Band theme={theme}>
      <nav aria-label="Settings" className="mb-7">
        <ul className="flex flex-wrap gap-2">
          {TABS.map(([path, label, Icon]) => (
            <li key={path}>
              <NavLink to={`/admin/settings/${path}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-current px-4 font-display font-bold hover:bg-black/8 aria-[current=page]:border-white aria-[current=page]:bg-white aria-[current=page]:text-maroon-deep">
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Title>{title}</Title>
      {children}
    </Band>
  );
}

/** Loads the settings for `Form`, which edits some of them. */
export const SettingsPage = ({ title, form: Form }) => (
  <>
    <PageMeta title={title} description="Restaurant settings." />
    <OneThing path="/api/settings">{(settings) => <Form settings={settings} />}</OneThing>
  </>
);

/** Stays in sight while there is something to save. */
export function SaveBar({ dirty, busy, saved, failure }) {
  return (
    <div className={`${dirty ? 'sticky bottom-4 z-10 shadow-soft' : ''} mt-10 flex w-fit max-w-full flex-wrap items-center gap-x-5 gap-y-2 rounded-[2rem] bg-turmeric-soft p-3 pr-6`}>
      <button type="submit" aria-disabled={busy} className={SAVE}><Save aria-hidden="true" className="size-5 shrink-0" /> {busy ? 'Saving…' : 'Save changes'}</button>
      <p role="status" className="font-semibold">{dirty ? 'Not saved yet' : saved && 'Saved. Customers see it now.'}</p>
      <Failure>{failure}</Failure>
    </div>
  );
}
