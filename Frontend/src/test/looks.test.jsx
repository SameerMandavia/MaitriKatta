import { existsSync } from 'node:fs';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { changes } from '../admin/activity.js';
import Sky from '../components/looks/Sky.jsx';
import { addDays, indiaDay } from '../lib/indiaDays.js';
import { lookOn, LOOKS, suggestedDays, whenShown } from '../lib/looks.js';
import { pickDay } from './controls.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const today = indiaDay();
const look = (id, more) => ({ look: id, on: true, from: today, to: today, greeting: '', ...more });
const dishes = page(...['Paneer Tikka', 'Dal Makhani'].map((name, id) => ({ id, name, pricePaise: 24900, veg: true, inStock: true, imageUrl: '/x.jpg', category: { slug: 'starters', name: 'Starters' } })));
const open = (festivalLooks, path = '/') => renderApp(path, { '/api/settings': { ...settings, tagline: 'Hot food', festivalLooks }, '/api/dishes': dishes });
const greeting = (name) => screen.findByRole('heading', { level: 1, name });
const sky = () => document.querySelector('[data-sky]');

describe('which look shows', () => {
  const list = [look('sankranti', { from: '2027-01-13', to: '2027-01-25' }), look('republic', { from: '2027-01-24', to: '2027-01-26', greeting: 'Jai Hind!' }), look('holi', { on: false, from: '2027-01-01', to: '2027-12-31' }), look('unknown', { from: '2027-01-01', to: '2027-12-31' })];

  it('follows the days, and where two meet the later one', () => {
    expect(['2027-01-12', '2027-01-13', '2027-01-24', '2027-01-26', '2027-01-27'].map((day) => lookOn(list, day)?.id)).toEqual([undefined, 'sankranti', 'republic', 'republic', undefined]);
    expect(lookOn(list, '2027-01-26').greeting).toBe('Jai Hind!');
    expect(lookOn(list, '2027-01-13').greeting).toBe(LOOKS.sankranti.greeting);
  });

  it('suggests the next days, but only those it knows', () => {
    expect(suggestedDays('republic', '2027-01-26')).toEqual(['2027-01-24', '2027-01-26']);
    expect(suggestedDays('republic', '2027-01-27')).toEqual(['2028-01-24', '2028-01-26']);
    expect(suggestedDays('holi', '2026-06-01')).toEqual(['2027-03-20', '2027-03-23']);
    expect(suggestedDays('holi', '2027-04-01')).toEqual(['2028-03-09', '2028-03-12']);
    expect(suggestedDays('holi', '2028-04-01')).toEqual(['', '']);
    expect(['2027-01-01', '2027-01-03'].map((day) => suggestedDays('new-year', day))).toEqual([['2026-12-30', '2027-01-02'], ['2027-12-30', '2028-01-02']]);
    expect(suggestedDays('winter', '2027-02-28')).toEqual(['2026-11-01', '2027-02-28']);
  });

  it('puts a festival before a season', () => {
    const both = [look('diwali', { from: '2027-10-26', to: '2027-11-03' }), look('winter', { from: '2027-11-01', to: '2028-02-28' })];
    expect(['2027-11-02', '2027-11-04'].map((day) => lookOn(both, day).id)).toEqual(['diwali', 'winter']);
  });

  it('says when one shows', () => {
    const when = (from, to, on = true) => whenShown({ on, from, to }, '2027-01-10');
    expect([when('2027-01-09', '2027-01-12'), when('2027-01-09', '2027-01-10'), when('2027-01-11', '2027-01-12'), when('2027-01-13', '2027-01-16'), when('2027-01-01', '2027-01-09'), when('', ''), when('2027-01-09', '2027-01-12', false)])
      .toEqual(['Shows now', 'Shows now, until tonight', 'Starts tomorrow', 'Starts in 3 days', 'Over', 'Choose its days', 'Off']);
  });
});

describe.each(Object.keys(LOOKS))('the look %s', (id) => {
  it('has days, a short greeting, a picture for staff and a drawing', async () => {
    expect(suggestedDays(id, '2027-01-05').every(Boolean)).toBe(true);
    expect(LOOKS[id].greeting.length).toBeLessThanOrEqual(70);
    expect(existsSync(`public/images/looks/${id}.webp`)).toBe(true);
    render(<Sky look={{ ...LOOKS[id], id }} />);
    await waitFor(() => expect(sky().querySelectorAll('.absolute svg').length).toBeGreaterThan(0), { timeout: 5000 });
  });
});

describe('the homepage at a festival', () => {
  it('has the picture and the greeting, and lets its decorations rest', async () => {
    open([look('holi', { greeting: 'Rang barse!' })]);
    await greeting('Rang barse!');
    expect(sky()).toHaveAttribute('data-sky', 'holi');
    const button = await screen.findByRole('button', { name: 'Keep the decorations still' });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(sky()).toHaveAttribute('data-still', 'true');
  });

  it('is the usual one on other days', async () => {
    open([look('holi', { from: addDays(today, 1), to: addDays(today, 2) })]);
    await greeting('Hot food');
    expect(sky()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Keep the decorations still' })).not.toBeInTheDocument();
  });

  it('can be looked at on any day', async () => {
    open([], '/?look=sankranti');
    await greeting(LOOKS.sankranti.greeting);
    expect(sky()).toHaveAttribute('data-sky', 'sankranti');
  });

  it('ignores a look that there is not', async () => {
    open([], '/?look=constructor');
    await greeting('Hot food');
    expect(sky()).toBeNull();
  });

  it('remembers the look for the next visit', async () => {
    localStorage.setItem('mk_looks', JSON.stringify([look('republic')]));
    renderApp('/', { '/api/settings': reply(500, { message: 'Something broke.' }), '/api/dishes': dishes });
    expect(sky()).toHaveAttribute('data-sky', 'republic');
    await greeting(LOOKS.republic.greeting);
  });

  it('leaves the other pages orange', async () => {
    open([look('holi')], '/menu?look=holi');
    await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(localStorage.getItem('mk_looks')).toContain('holi'));
    expect(document.querySelector('[data-look]')).toBeNull();
  });
});

describe('the looks for staff', () => {
  beforeEach(() => localStorage.setItem('mk_logged_in', '1'));
  const edit = (festivalLooks) => {
    const all = { ...settings, festivalLooks, homeSections: [] };
    return renderApp('/admin/settings/website', { '/api/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'ADMIN' }, '/api/settings': all, 'PATCH /api/admin/settings': all, '/api/admin/dishes': page(), '/api/dishes': page() });
  };
  const saved = (fetchMock) => JSON.parse(fetchMock.mock.calls.find(([, { method }]) => method === 'PATCH')[1].body);

  it('switches one on with its next days and a greeting', async () => {
    const fetchMock = edit([]);
    await userEvent.click(await screen.findByRole('switch', { name: 'Republic Day' }));
    const words = screen.getByRole('textbox', { name: 'Greeting of Republic Day' });
    expect(words).toHaveValue('Happy Republic Day!');
    await userEvent.clear(words);
    await userEvent.type(words, 'Jai Hind!');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText(/^Saved/);
    const [from, to] = suggestedDays('republic', today);
    expect(saved(fetchMock)).toMatchObject({ festivalLooks: [{ look: 'republic', on: true, from, to, greeting: 'Jai Hind!' }] });
    expect(screen.getByRole('link', { name: 'Preview Holi' })).toHaveAttribute('href', '/?look=holi');
  });

  it('has those of the next weeks and those that are on in sight, and the others after a press', async () => {
    edit([look('diwali', { from: addDays(today, 300), to: addDays(today, 301) })]);
    const inMore = (name) => Boolean(screen.getByRole('switch', { name, hidden: true }).closest('details'));
    await screen.findByText('12 more looks');
    expect(inMore('Diwali')).toBe(false);
    expect(document.querySelectorAll('details [role="switch"]')).toHaveLength(12);
  });

  it('says what is wrong with the days', async () => {
    const day = addDays(today, 40);
    edit([look('holi', { from: '', to: '' })]);
    expect(await screen.findByText('Choose both days.')).toBeInTheDocument();
    await pickDay('First day of Holi', day);
    await pickDay('Last day of Holi', day);
    expect(screen.queryByText('Choose both days.')).not.toBeInTheDocument();
    await pickDay('First day of Holi', addDays(day, 1));
    expect(screen.getByText('The last day is before the first.')).toBeInTheDocument();
  });

  it('reads well in the activity log', () => {
    expect(changes({ action: 'SETTING_UPDATED', entityId: 'festivalLooks', oldValue: '[]', newValue: JSON.stringify([look('holi', { from: '2027-03-20', to: '2027-03-23', greeting: 'Hi' }), look('republic', { on: false, from: '', to: '' })]) }))
      .toEqual({ was: ['None'], now: [expect.stringMatching(/^Holi: .*20.* to .*23.*, “Hi”$/), 'Republic Day: off'] });
  });
});
