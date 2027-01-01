import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { salesBars, salesPeriod, salesScale } from '../admin/sales.js';
import { addDays } from '../lib/indiaDays.js';
import { pickDay } from './controls.js';
import { page, renderApp, reply } from './renderApp.jsx';

const API = { '/api/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'ADMIN' } };
const overview = { newOrders: 2, openOrders: 3, openMessages: 1, newReviews: 0, lowStockDishes: 0, uncollectedOrders: 1, uncollectedPaise: 30000, deliveredToday: 1, salesTodayPaise: 30000 };
const daysFrom = (first, count) => Array.from({ length: count }, (_, i) => ({ day: addDays(first, i), orders: i, salesPaise: i * 10000 }));
const sales = {
  from: '2027-01-01', to: '2027-01-07', cancelledOrders: 1, days: daysFrom('2027-01-01', 7),
  totals: { orders: 21, salesPaise: 210000, dishesPaise: 220000, discountPaise: 10000, deliveryFeePaise: 0, gstPaise: 0, cashDuePaise: 30000 },
  topDishes: [{ dishId: 1, name: 'Paneer Tikka', quantity: 30, salesPaise: 150000 }],
};
const urls = (fetchMock, path) => fetchMock.mock.calls.map(([url]) => new URL(url)).filter((url) => url.pathname === path);
const sent = (fetchMock, method) => fetchMock.mock.calls.filter(([, options]) => options.method === method)
  .map(([url, { body }]) => [new URL(url).pathname, body && JSON.parse(body)]);
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

describe('sales figures', () => {
  it('works out the period', () => {
    const period = (text) => salesPeriod(new URLSearchParams(text), '2027-03-02');
    expect(period('')).toMatchObject({ from: '2027-02-24', to: '2027-03-02' });
    expect(period('range=30')).toMatchObject({ from: '2027-02-01', to: '2027-03-02' });
    expect(period('range=dates&from=2026-03-02&to=2027-03-02').problem).toBeUndefined();
    expect(period('range=dates&from=2026-03-01&to=2027-03-02').problem).toMatch(/one year/);
    expect(period('range=dates&from=2027-03-02&to=2027-03-01').problem).toMatch(/before the first/);
    expect(period('range=dates&from=&to=2027-03-01').problem).toMatch(/Choose the first/);
  });

  it('draws days, or months when there are many, on a round scale', () => {
    expect(salesBars(daysFrom('2027-01-01', 7)).map((bar) => bar.label)[0]).toMatch(/Fri/);
    expect(salesBars(daysFrom('2027-01-01', 30)).filter((bar) => bar.label)).toHaveLength(6);
    const months = salesBars(daysFrom('2027-01-01', 90));
    expect(months.map((bar) => bar.label)).toEqual(['Jan', 'Feb', 'Mar']);
    expect(months.reduce((sum, bar) => sum + bar.orders, 0)).toBe(4005);
    expect(salesScale(60000)).toEqual([0, 20000, 40000, 60000]);
    expect(salesScale(61000).at(-1)).toBeGreaterThanOrEqual(61000);
    expect(salesScale(0)).toHaveLength(1);
  });

  it('shows what waits and what was sold', async () => {
    const fetchMock = renderApp('/admin/overview', { ...API, '/api/admin/overview': overview, '/api/admin/sales': sales });
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
    const today = await screen.findByRole('region', { name: 'Today' });
    await waitFor(() => expect(today).toHaveTextContent('Sales today₹300Delivered1Still open3Average order₹300'));
    const jobs = within(screen.getByRole('region', { name: 'Waiting for you' })).getAllByRole('link');
    expect(jobs.map((job) => job.textContent)).toEqual(['2new orders', '1message to answer', '1order with ₹300 cash due']);
    expect(await screen.findByText(/^21 orders delivered, ₹100 each on average. 1 order cancelled/)).toBeInTheDocument();
    const chart = screen.getByRole('slider', { name: 'Sales per day' });
    chart.focus();
    expect(chart).toHaveAttribute('aria-valuetext', expect.stringMatching(/7 Jan 2027: ₹600, 6 orders/));
    await userEvent.keyboard('{ArrowLeft}');
    expect(chart).toHaveAttribute('aria-valuetext', expect.stringMatching(/6 Jan 2027: ₹500/));
    await click('Choose dates');
    await pickDay('First day', '2026-12-01');
    await pickDay('Last day', '2026-12-31');
    await vi.waitFor(() => expect(urls(fetchMock, '/api/admin/sales').at(-1).search).toBe('?from=2026-12-01&to=2026-12-31'));
    await pickDay('Last day', '2026-11-30');
    expect(await screen.findByText('The last day cannot be before the first.')).toBeInTheDocument();
  });
});

describe('contact messages', () => {
  const message = { id: 4, name: 'Ravi', phone: '+919800000009', message: 'Do you cater?', createdAt: '2027-01-04T06:30:00Z', handledAt: null, handledBy: null };

  it('marks one as answered, and deletes only after a second press', async () => {
    const fetchMock = renderApp('/admin/messages', {
      ...API, '/api/admin/contact-messages': page(message), 'PUT /api/admin/contact-messages/4/handled': reply(204, null), 'DELETE /api/admin/contact-messages/4': reply(404, { message: 'This message does not exist.' }),
    });
    expect(await screen.findByRole('heading', { level: 1, name: '1 message is waiting' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+91 98000 00009' })).toHaveAttribute('href', 'tel:+919800000009');
    await click('Mark as answered');
    expect(sent(fetchMock, 'PUT')).toEqual([['/api/admin/contact-messages/4/handled', { handled: true }]]);
    await click('More for Ravi');
    await click('Delete');
    expect(sent(fetchMock, 'DELETE')).toHaveLength(0);
    await click('Yes, delete it');
    expect(await screen.findByRole('alert')).toHaveTextContent('This message does not exist.');
  });
});

describe('customers', () => {
  const customer = { id: 9, name: 'Asha Patil', maskedPhone: '••••••0001', joinedAt: '2026-12-01T06:30:00Z', orders: 2, cancelledOrders: 0, spentPaise: 51800, lastOrderAt: '2027-01-04T06:30:00Z' };

  it('searches by the last digits only', async () => {
    const fetchMock = renderApp('/admin/customers', { ...API, '/api/admin/customers': page(customer) });
    expect(await screen.findByRole('link', { name: 'Asha Patil' })).toHaveAttribute('href', '/admin/customers/9');
    await userEvent.click(screen.getByRole('searchbox'));
    await userEvent.paste('98000 00001');
    await click('Spent most');
    await vi.waitFor(() => expect(urls(fetchMock, '/api/admin/customers').at(-1).search).toBe('?page=0&size=20&order=MOST_SPENT&q=0001'));
    expect(await screen.findByRole('heading', { level: 1, name: '1 customer found' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url.includes('98000'))).toBe(false);
  });

  it('asks for the phone number only when it is wanted', async () => {
    const fetchMock = renderApp('/admin/customers/9', {
      ...API, '/api/admin/customers/9': customer, '/api/admin/orders': page(), 'POST /api/admin/customers/9/reveal-phone': { phone: '+919800000001' },
    });
    expect(await screen.findByText('••••••0001')).toBeInTheDocument();
    expect(sent(fetchMock, 'POST')).toHaveLength(0);
    await click('Show phone number');
    expect(await screen.findByRole('link', { name: '+91 98000 00001' })).toBeInTheDocument();
    expect(sent(fetchMock, 'POST')).toEqual([['/api/admin/customers/9/reveal-phone', undefined]]);
    expect(urls(fetchMock, '/api/admin/orders').map((url) => url.searchParams.get('customerId'))).toContain('9');
  });
});
