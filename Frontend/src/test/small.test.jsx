import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { missing } from '../admin/BeforeOpening.jsx';
import { orderCount } from '../admin/CustomersPage.jsx';
import { api } from '../lib/api.js';
import { EARLY_REQUESTS, earlyScript, takeEarly } from '../lib/early.js';
import { scrollKey } from '../lib/scrollKey.js';
import { searchDishes } from '../lib/search.js';
import { page, renderApp, settings } from './renderApp.jsx';

const dish = (name, category, description = '') => ({ name, description, category: { name: category } });
const MENU = [
  dish('Paneer Tikka', 'Starters', 'Smoky, with mint chutney'), dish('Chicken Biryani', 'Rice'), dish('Garlic Naan', 'Breads'),
  dish('Dal Tadka', 'Main course'), dish('Sweet Lassi', 'Drinks'), dish('Shrikhand', 'Desserts'),
];
const found = (text) => [...searchDishes(MENU, text).dishes].map(({ name }) => name);

describe('search', () => {
  it.each([
    ['panir', 'Paneer Tikka'], ['panner', 'Paneer Tikka'], ['tika', 'Paneer Tikka'], ['biriyani', 'Chicken Biryani'], ['briyani', 'Chicken Biryani'],
    ['chiken', 'Chicken Biryani'], ['nan', 'Garlic Naan'], ['daal', 'Dal Tadka'], ['lasi', 'Sweet Lassi'], ['shreekhand', 'Shrikhand'],
  ])('finds %s', (typed, name) => expect(found(typed)).toEqual([name]));

  it('prefers exact words, guesses nothing far-fetched, and says when it guessed', () => {
    expect(found('mint')).toEqual(['Paneer Tikka']);
    expect(searchDishes(MENU, 'paneer').guessed).toBe(false);
    expect(searchDishes(MENU, 'panir').guessed).toBe(true);
    for (const nothing of ['pizza', 'burger', 'xyz', '!!!']) expect(found(nothing)).toEqual([]);
    expect(found('')).toHaveLength(MENU.length);
  });
});

describe('live orders on a phone', () => {
  it('has a tab with a number for each column', async () => {
    localStorage.setItem('mk_logged_in', '1');
    const order = { orderNumber: 'MK-9', status: 'PREPARING', items: [], totalPaise: 100, customerName: 'Asha', placedAt: new Date().toISOString(), estimatedMinutes: 35, codPaymentStatus: 'PENDING' };
    renderApp('/admin/orders', { '/api/auth/me': { id: 1, name: 'Owner', role: 'ADMIN' }, '/api/admin/orders': page(order) });
    const tabs = await screen.findByRole('group', { name: 'Orders to show' });
    const tab = await within(tabs).findByRole('button', { name: /^1\s*Preparing/ });
    expect(within(tabs).getByRole('button', { pressed: true })).toHaveTextContent(/^0/);
    await userEvent.click(tab);
    expect(tab).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('small things', () => {
  it('starts an address that was typed at the top, but remembers pages of the visit', () => {
    expect(scrollKey({ key: 'default', pathname: '/menu' })).toBe('/menu');
    expect(scrollKey({ key: 'abc', pathname: '/menu' })).toBe('abc');
  });

  it('counts cancelled orders of a customer too', () => {
    expect(orderCount({ orders: 0, cancelledOrders: 1, lastOrderAt: '2027-01-01T06:30:00Z' })).not.toMatch(/^0/);
  });

  it('lists what a real restaurant still has to fill in', () => {
    expect(missing(settings)).toEqual([]);
    expect(missing({ ...settings, restaurantLatitude: null, fssaiNumber: '' })).toHaveLength(2);
    const policies = (needsReview) => [{ slug: 'terms', needsReview: false }, { slug: 'privacy', needsReview }];
    expect(missing(settings, policies(true)).map(([, , to]) => to)).toEqual(['/admin/settings/policies']);
    expect(missing(settings, policies(false))).toEqual([]);
  });
});

describe('early requests', () => {
  it('asks exactly what the page asks later, once', async () => {
    const fetchMock = renderApp('/menu');
    await screen.findAllByRole('heading');
    const asked = () => fetchMock.mock.calls.map(([url]) => url.replace(/^https?:\/\/[^/]+/, ''));
    await vi.waitFor(() => expect(asked()).toEqual(expect.arrayContaining(EARLY_REQUESTS['/menu'])));
  });

  it('gives each answer to the first request only', async () => {
    const answer = { ok: true, status: 200, json: async () => ({ early: true }), clone: () => answer };
    const fetchMock = vi.fn(async () => answer);
    vi.stubGlobal('fetch', fetchMock);
    window.eval(earlyScript(''));
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(EARLY_REQUESTS['/']);
    expect(await api.get('/api/settings')).toEqual({ early: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(takeEarly('/api/settings')).toBeUndefined();
    delete window.early;
  });
});
