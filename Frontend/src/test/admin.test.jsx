import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, renderApp, reply } from './renderApp.jsx';

const admin = { id: 1, name: 'Owner', phone: null, email: 'owner@example.com', role: 'ADMIN' };
const order = (orderNumber, status, more) => ({
  orderNumber, status, placedAt: new Date().toISOString(), scheduledFor: null, estimatedMinutes: 35,
  items: [{ dishId: 1, name: 'Paneer Tikka', veg: true, unitPricePaise: 24900, quantity: 2, lineTotalPaise: 49800 }],
  subtotalPaise: 49800, promoCode: null, discountPaise: 0, distanceKm: 2.5, deliveryFeePaise: 2000, gstRatePercent: 0, gstPaise: 0,
  totalPaise: 51800, codPaymentStatus: 'PENDING', cancelReason: null, cancellationFeePaise: 0, customerName: 'Asha',
  customerPhone: '+919800000001', deliveryAddress: 'Flat 1, Some Road, Pune 411001', notes: null, statusHistory: [], ...more,
});
const detail = (value, more) => ({ order: value, cashCollectedAt: null, history: [{ status: 'PLACED', at: value.placedAt, by: 'Asha' }], ...more });
const quiet = { newOrders: 0, openOrders: 0, openMessages: 0, newReviews: 0, lowStockDishes: 0, uncollectedOrders: 0, uncollectedPaise: 0, deliveredToday: 0, salesTodayPaise: 0 };
const API = { '/api/auth/me': admin };
const calls = (fetchMock, method) => fetchMock.mock.calls.filter(([, options]) => options.method === method)
  .map(([url, { body }]) => [new URL(url).pathname, JSON.parse(body)]);
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

describe('access to the dashboard', () => {
  it('asks staff to log in with their email', async () => {
    localStorage.clear();
    renderApp('/admin', { 'POST /api/auth/login': admin, '/api/admin/overview': quiet });
    await userEvent.type(await screen.findByRole('textbox', { name: 'Email' }), 'owner@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'long-password');
    await click('Log in');
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
  });

  it('turns customers away without asking for orders', async () => {
    const fetchMock = renderApp('/admin/orders', { '/api/auth/me': { ...admin, role: 'CUSTOMER' } });
    expect(await screen.findByRole('heading', { name: 'This page is for staff' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url.includes('/api/admin'))).toBe(false);
  });
});

describe('side menu', () => {
  it('can be made narrow and wide, and keeps its names', async () => {
    renderApp('/admin', { ...API, '/api/admin/overview': quiet });
    await click('Make the menu narrow');
    expect(screen.getByRole('button', { name: 'Make the menu wide' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Offers' })).toBeInTheDocument();
    expect(localStorage.getItem('mk_menu_small')).toBe('1');
    await click('Make the menu wide');
    expect(localStorage.getItem('mk_menu_small')).toBe('0');
  });
});

describe('live orders', () => {
  afterEach(() => vi.useRealTimers());
  const column = (name) => within(screen.getByRole('region', { name: new RegExp(`^${name}`) }));

  it('sorts orders into columns and moves one on', async () => {
    let status = 'PLACED';
    const fetchMock = renderApp('/admin/orders', {
      ...API,
      '/api/admin/orders': () => page(order('MK-1', status, { notes: 'No onion' }), order('MK-2', 'OUT_FOR_DELIVERY')),
      'PATCH /api/admin/orders/MK-1/status': (body) => { status = body.status; return detail(order('MK-1', status)); },
    });
    await screen.findByRole('link', { name: 'MK-1' });
    expect(column('New').getByText('No onion')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '1 new order is waiting' })).toBeInTheDocument();
    expect(column('Out for delivery').getByRole('button', { name: /Delivered, ₹518 collected/ })).toBeInTheDocument();
    await click('Start preparing: MK-1');
    expect(await column('Preparing').findByRole('link', { name: 'MK-1' })).toBeInTheDocument();
    expect(calls(fetchMock, 'PATCH')).toEqual([['/api/admin/orders/MK-1/status', { status: 'PREPARING', cashCollected: false }]]);
  });

  it('adds up the dishes still to be cooked, without orders on the road', async () => {
    renderApp('/admin/orders', {
      ...API,
      '/api/admin/orders': page(order('MK-1', 'PLACED'), order('MK-2', 'PREPARING'), order('MK-3', 'OUT_FOR_DELIVERY')),
    });
    const dishes = within(await screen.findByRole('region', { name: 'To cook now' })).getAllByRole('listitem');
    expect(dishes.map((dish) => dish.textContent)).toEqual(['4Paneer Tikka']);
    expect(screen.getByText(/Riders are bringing back/)).toHaveTextContent('₹518');
  });

  it('shows why a change was refused', async () => {
    renderApp('/admin/orders', {
      ...API,
      '/api/admin/orders': page(order('MK-1', 'PLACED')),
      'PATCH /api/admin/orders/MK-1/status': reply(409, { message: 'This order is now cancelled.' }),
    });
    await click('Start preparing: MK-1');
    expect(await screen.findByRole('alert')).toHaveTextContent('This order is now cancelled.');
  });

  it('announces new orders and keeps the old list when a refresh fails', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const answers = [page(order('MK-1', 'PLACED')), page(order('MK-1', 'PLACED'), order('MK-2', 'PLACED')), reply(500, { message: 'Broken.' })];
    renderApp('/admin/orders', { ...API, '/api/admin/orders': () => (answers.length > 1 ? answers.shift() : answers[0]) });
    await screen.findByRole('link', { name: 'MK-1' });
    expect(screen.queryByText(/^New order/)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(await screen.findByText('New order MK-2')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(await screen.findByRole('alert')).toHaveTextContent('may be out of date');
    expect(screen.getByRole('link', { name: 'MK-2' })).toBeInTheDocument();
  });
});

describe('one order', () => {
  it('needs a reason to cancel and keeps cooked dishes out of stock', async () => {
    let current = order('MK-1', 'PREPARING');
    const fetchMock = renderApp('/admin/orders/MK-1', {
      ...API,
      '/api/admin/orders/MK-1': () => detail(current),
      'POST /api/admin/orders/MK-1/cancel': ({ reason }) => { current = order('MK-1', 'CANCELLED', { cancelReason: reason, codPaymentStatus: 'FAILED' }); return detail(current); },
    });
    await click('Cancel order');
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    await click('Cancel order');
    expect(screen.getByRole('textbox', { name: /^Reason/ })).toHaveAccessibleDescription('Say why the order is cancelled.');
    expect(calls(fetchMock, 'POST')).toHaveLength(0);
    await userEvent.type(screen.getByRole('textbox', { name: /^Reason/ }), 'Gas ran out');
    await click('Cancel order');
    expect(await screen.findByText('Cancelled: Gas ran out')).toBeInTheDocument();
    expect(calls(fetchMock, 'POST')).toEqual([['/api/admin/orders/MK-1/cancel', { reason: 'Gas ran out', returnToStock: false }]]);
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it('takes back cash that was marked by mistake', async () => {
    const fetchMock = renderApp('/admin/orders/MK-1', {
      ...API,
      '/api/admin/orders/MK-1': detail(order('MK-1', 'DELIVERED', { codPaymentStatus: 'COLLECTED' }), { cashCollectedAt: '2027-01-04T06:30:00Z' }),
      'PUT /api/admin/orders/MK-1/cash': {},
    });
    await click('Marked by mistake');
    expect(calls(fetchMock, 'PUT')).toEqual([['/api/admin/orders/MK-1/cash', { collected: false }]]);
  });

  it('prints a ticket with dishes, address and cash to collect', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderApp('/admin/orders/MK-1/ticket', { ...API, '/api/admin/orders/MK-1': detail(order('MK-1', 'PLACED')) });
    const ticket = await screen.findByRole('article');
    for (const text of ['2 ×', 'Paneer Tikka', 'Some Road', 'Collect ₹518']) expect(ticket).toHaveTextContent(text);
    await click('Print');
    expect(print).toHaveBeenCalledOnce();
  });
});

describe('all orders', () => {
  it('filters, and never puts a whole phone number in a web address', async () => {
    const fetchMock = renderApp('/admin/orders/all', { ...API, '/api/admin/orders': page(order('MK-1', 'DELIVERED')) });
    await screen.findByRole('link', { name: 'MK-1' });
    await click('Delivered');
    await userEvent.click(screen.getByRole('searchbox'));
    await userEvent.paste('+91 98000 01234');
    await vi.waitFor(() => expect(fetchMock.mock.calls.at(-1)[0]).toContain('q=1234'));
    expect(fetchMock.mock.calls.at(-1)[0]).toContain('status=DELIVERED');
    expect(fetchMock.mock.calls.some(([url]) => url.includes('98000'))).toBe(false);
  });
});
