import { ArrowDown, ArrowUp, ExternalLink, RotateCcw, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { buttonClass } from '../components/ButtonLink.jsx';
import { DishPlate } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useGlide } from '../hooks/useGlide.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { cutPhoto } from '../lib/cutPhoto.js';
import { ARROW, LINK } from './buttons.js';
import { AddDish } from './DishLines.jsx';
import Looks from './Looks.jsx';
import { Failure, Loading, PhotoButton } from './parts.jsx';
import { Panel, SaveBar, SettingsPage } from './SettingsFrame.jsx';
import Switch from './Switch.jsx';
import { useSettingsForm } from './useSettingsForm.js';
import { PART_NAMES } from './website.js';

const HEADINGS = ['categories', 'popular', 'offers', 'story', 'testimonials', 'visit'];
const TEXTS = [
  'announcementText', 'marathiName', 'tagline', 'storyText', 'storyImageText', 'trackingPlaced', 'trackingPreparing', 'trackingOutForDelivery',
  'trackingDelivered', 'trackingThanks', 'shareTitle', 'shareText', 'whatsappNumber', ...HEADINGS.map((id) => `${id}Title`),
];
const FIELDS = { festivalLooks: 'list', homeSections: 'list', ...Object.fromEntries(TEXTS.map((name) => [name, 'text'])) };
const SHARE_SIZE = { width: 1200, height: 630 };
const SHOWN_AT_MOST = 8; // on the homepage
const MOST_TOP_DISHES = 20;

const swap = (list, index, step) => {
  const next = [...list];
  [next[index], next[index + step]] = [next[index + step], next[index]];
  return next;
};

/** A photo of the website, saved as soon as it is chosen. `children(url)` shows it; without an own photo, `url` is null. */
function OwnPhoto({ name, settings, size, title, children }) {
  const { retry } = useSite();
  const [url, setUrl] = useState(settings[name]);
  const { busy, failure, run } = useRequest();
  const path = `/api/admin/settings/${name}/image`;
  const save = (request) => run(async () => {
    setUrl((await request())[name]);
    retry();
  });
  const choose = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // lets the same file be chosen again
    if (!file || busy) return;
    const body = new FormData();
    body.append('file', await cutPhoto(file, size, { jpeg: Boolean(size) }), 'photo');
    save(() => api.post(path, body));
  };
  return (
    <div role="group" aria-label={title} aria-busy={busy} className="grid content-start justify-items-start gap-3">
      <p className="font-display font-bold">{title}</p>
      {children(url)}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <PhotoButton hasPhoto onChange={choose} />
        {url && <button type="button" aria-disabled={busy} onClick={() => save(() => api.delete(path))} className={LINK}><RotateCcw aria-hidden="true" className="size-5 shrink-0" /> Use the standard one</button>}
      </div>
      <p role="status" className="empty:hidden">{busy && 'Saving…'}</p>
      <Failure>{failure}</Failure>
    </div>
  );
}

/** The parts of the homepage: which ones there are, in what order, and their headings. */
function Parts({ value, onChange, field }) {
  const parts = JSON.parse(value);
  const listRef = useRef(null);
  useGlide(listRef);
  const set = (next) => onChange({ target: { value: JSON.stringify(next) } });
  return (
    <ol ref={listRef} className="relative divide-y divide-coal/12">
      {parts.map(({ id, shown }, index) => {
        const name = PART_NAMES[id];
        return (
          <li key={id} data-glide={id} className="grid items-center gap-x-5 gap-y-2 bg-white py-3 max-sm:grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
            <Switch on={shown} onChange={(on) => set(parts.map((part) => (part.id === id ? { ...part, shown: on } : part)))}>{name}</Switch>
            {index === 0 ? <p className="col-span-2 text-ink-soft">Always comes first</p> : (
              <>
                <div className="max-sm:order-last max-sm:col-span-2"><Field label="Heading" aria-label={`Heading of ${name}`} maxLength={60} {...field(`${id}Title`)} /></div>
                <div className="flex sm:self-end">
                  <button type="button" disabled={index === 1} aria-label={`Move ${name} up`} onClick={() => set(swap(parts, index, -1))} className={ARROW}><ArrowUp aria-hidden="true" /></button>
                  <button type="button" disabled={index === parts.length - 1} aria-label={`Move ${name} down`} onClick={() => set(swap(parts, index, 1))} className={ARROW}><ArrowDown aria-hidden="true" /></button>
                </div>
              </>
            )}
            {id === 'visit' && !shown && <p className="order-last col-span-2 leading-snug sm:col-span-3">Customers cannot send you messages while this is hidden.</p>}
          </li>
        );
      })}
    </ol>
  );
}

function WebsiteForm({ settings }) {
  const { values, formRef, field, submit, bar } = useSettingsForm(settings, FIELDS);
  return (
    <form ref={formRef} noValidate onSubmit={submit} className="max-w-5xl">
      <div className="grid gap-5">
        <Panel title="Top of the website">
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Announcement" hint="A small bar above everything. Leave it empty to show none." maxLength={200} {...field('announcementText')} /></div>
            <Field label="Name in Marathi" hint="The large name in the logo. Leave it empty to show only the English name." lang="mr" maxLength={40} {...field('marathiName')} />
            <Field label="Line above the turntable" maxLength={70} {...field('tagline')} />
            <OwnPhoto name="logoImageUrl" settings={settings} title="Logo">
              {(url) => <span className="band grid place-items-center rounded-3xl p-4"><img src={url ?? '/favicon.svg'} alt="" className={`size-20 object-cover ${url ? 'rounded-2xl bg-white' : ''}`} /></span>}
            </OwnPhoto>
          </div>
        </Panel>
        <Panel title="Festivals and seasons">
          <Looks {...field('festivalLooks')} />
        </Panel>
        <Panel title="Homepage">
          <Parts {...field('homeSections')} field={field} />
        </Panel>
        <Panel title="Our story">
          <div className="grid items-start gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
            <OwnPhoto name="storyImageUrl" settings={settings} title="Photo">
              {(url) => <img src={url ?? '/images/story-chai.jpg'} alt={values.storyImageText} className="plate size-44 object-cover" />}
            </OwnPhoto>
            <div className="grid gap-5">
              <Field label="Text" hint="Leave an empty line to start a new paragraph." as="textarea" rows={9} maxLength={2000} {...field('storyText')} />
              <Field label="What the photo shows" hint="Read out to people who cannot see it." maxLength={150} {...field('storyImageText')} />
            </div>
          </div>
        </Panel>
        <Panel title="What customers read about their order">
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <Field label="Order placed" maxLength={60} {...field('trackingPlaced')} />
            <Field label="Cooking" maxLength={60} {...field('trackingPreparing')} />
            <Field label="Out for delivery" maxLength={60} {...field('trackingOutForDelivery')} />
            <Field label="Delivered" maxLength={60} {...field('trackingDelivered')} />
            <div className="sm:col-span-2"><Field label="Thank you, after the delivery" maxLength={200} {...field('trackingThanks')} /></div>
          </div>
        </Panel>
        <Panel title="When somebody shares your website">
          <div className="grid items-start gap-5 sm:grid-cols-2 sm:gap-8">
            <OwnPhoto name="shareImageUrl" settings={settings} size={SHARE_SIZE} title="Picture">
              {(url) => <img src={url ?? '/images/share.jpg'} alt="" className="aspect-[1200/630] w-full rounded-2xl object-cover" />}
            </OwnPhoto>
            <div className="grid gap-5">
              <Field label="Words after your name" hint="Also shown on Google and in the browser tab." maxLength={60} {...field('shareTitle')} />
              <Field label="Text" hint="WhatsApp shows new words after the website has been published again." as="textarea" rows={4} maxLength={200} aria-label="Text for shared links" {...field('shareText')} />
            </div>
          </div>
        </Panel>
        <Panel title="WhatsApp">
          <Field label="WhatsApp number" hint="Customers get a button that opens a chat with you. Leave it empty to show none." type="tel" maxLength={20} {...field('whatsappNumber')} />
        </Panel>
      </div>
      <SaveBar {...bar} />
    </form>
  );
}

/** The popular dishes: on the turntable and below it. Each change is saved at once. */
function TopDishes() {
  const { data, error, loading, refresh } = useLive('/api/admin/dishes?popular=true&sort=popularPosition&sort=category.displayOrder&size=100');
  const [changed, setChanged] = useState(null); // shown while it is being saved
  const { busy, failure, run } = useRequest();
  const listRef = useRef(null);
  useGlide(listRef);
  const dishes = changed ?? data?.items ?? [];
  const save = async (next) => {
    if (busy) return;
    setChanged(next);
    await run(() => api.put('/api/admin/dishes/popular', { ids: next.map(({ id }) => id) }));
    await refresh();
    setChanged(null);
  };
  return (
    <div className="mt-5 max-w-5xl">
      <Panel title="Top dishes">
        <p className="-mt-2 mb-3 leading-snug">These turn on the turntable. The first {SHOWN_AT_MOST} that are on the menu show on the homepage. Changes here are saved at once.</p>
        {error && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
        {loading && <Loading />}
        <Failure>{failure}</Failure>
        <ol ref={listRef} aria-label="Top dishes" aria-busy={busy} className="relative divide-y divide-coal/12">
          {dishes.map((dish, index) => (
            <li key={dish.id} data-glide={dish.id} className="flex items-center gap-3 bg-white py-2">
              <span aria-hidden="true" className="w-6 text-center font-display text-xl font-bold">{index + 1}</span>
              <DishPlate dish={dish} className="size-12 max-sm:hidden" />
              <p className="min-w-0 flex-1 font-display text-lg leading-tight font-bold wrap-anywhere">{dish.name}{dish.active === false && <span className="block font-sans text-base font-normal text-ink-soft">Hidden from the menu</span>}</p>
              <div className="flex shrink-0">
                <button type="button" disabled={index === 0} aria-label={`Move ${dish.name} up`} onClick={() => save(swap(dishes, index, -1))} className={ARROW}><ArrowUp aria-hidden="true" /></button>
                <button type="button" disabled={index === dishes.length - 1} aria-label={`Move ${dish.name} down`} onClick={() => save(swap(dishes, index, 1))} className={ARROW}><ArrowDown aria-hidden="true" /></button>
                <button type="button" aria-label={`Take ${dish.name} off the top dishes`} onClick={() => save(dishes.filter(({ id }) => id !== dish.id))} className={ARROW}><X aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ol>
        {data && dishes.length < MOST_TOP_DISHES && <div className="mt-4"><AddDish soldOutToo taken={dishes.map(({ id }) => id)} onAdd={(dish) => save([...dishes, dish])} /></div>}
      </Panel>
    </div>
  );
}

const Website = ({ settings }) => (
  <>
    <p className="mb-5"><a href="/" target="_blank" rel="noreferrer" className={buttonClass('outline')}><ExternalLink aria-hidden="true" className="size-5 shrink-0" /> See the website</a></p>
    <WebsiteForm settings={settings} />
    <TopDishes />
  </>
);

export default function WebsitePage() {
  return <SettingsPage title="Website" text="The words and photos that customers see." form={Website} />;
}
