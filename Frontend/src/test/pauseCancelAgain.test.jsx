import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, renderApp, reply } from './renderApp.jsx';

const customer = { id: 7, name: 'Asha', phone: '+919800000001', email: null, role: 'CUSTOMER' };
const admin = { id: 1, name: 'Owner', phone: null, email: 'owner@example.com', role: 'ADMIN' };
const line = (dishId, name, quantity = 1) => ({ dishId, name, veg: true, unitPricePaise: 20000, quantity, lineTotalPaise: 20000 * quantity });
const order = (status, more) => ({
  orderNumber: 'MK-1', status, placedAt: new Date().toISOString(), scheduledFor: null, estimatedMinutes: 35, items: [line(1, 'Paneer Tikka', 2)],
  subtotalPaise: 40000, promoCode: null, discountPaise: 0, distanceKm: 1, deliveryFeePaise: 0, gstRatePercent: 0, gstPaise: 0, totalPaise: 40000,
  codPaymentStatus: 'PENDING', cancelReason: null, cancelledByCustomer: false, cancellationFeePaise: 0, customerName: 'Asha', customerPhone: '+919800000001',
  deliveryAddress: 'Flat 1, Some Road', notes: null, statusHistory: [], review: null, ...more,
});
const dish = (id, name, more) => ({ id, name, description: '', pricePaise: 20000, veg: true, inStock: true, imageUrl: null, category: { slug: 'starters', name: 'Starters' }, ...more });
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));
const requests = (fetchMock, method) => fetchMock.mock.calls.filter(([, options]) => options.method === method).map(([url, { body }]) => [new URL(url).pathname, body && JSON.parse(body)]);

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));
afterEach(() => vi.useRealTimers());

describe('cancelling an order', () => {
  it('asks first, then cancels for free', async () => {
    let now = order('PLACED');
    const fetchMock = renderApp('/orders/MK-1', {
      '/api/auth/me': customer,
      '/api/orders/MK-1': () => now,
      'POST /api/orders/MK-1/cancel': () => { now = order('CANCELLED', { cancelledByCustomer: true, codPaymentStatus: 'FAILED' }); return now; },
    });
    await click('Cancel order');
    expect(screen.getByRole('heading', { name: 'Cancel this order?' })).toHaveFocus();
    await click('Keep my order');
    expect(screen.getByRole('button', { name: 'Cancel order' })).toHaveFocus();
    await click('Cancel order');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Cancel this order?' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel order' })).toHaveFocus();
    expect(requests(fetchMock, 'POST')).toEqual([]);
    await click('Cancel order');
    await click('Yes, cancel it');
    expect(await screen.findByText('You cancelled this order. There is nothing to pay.')).toBeInTheDocument();
    expect(requests(fetchMock, 'POST')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it('says so when the kitchen was faster', async () => {
    let now = order('PLACED');
    renderApp('/orders/MK-1', {
      '/api/auth/me': customer,
      '/api/orders/MK-1': () => now,
      'POST /api/orders/MK-1/cancel': () => { now = order('PREPARING'); return reply(409, { code: 'ORDER_IN_PROGRESS', message: 'We have already started on this order.' }); },
    });
    await click('Cancel order');
    await click('Yes, cancel it');
    expect(await screen.findByRole('heading', { name: 'Your food is being cooked' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('We have already started on this order.');
    expect(screen.getByRole('alert')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it('is not offered once the kitchen has started', async () => {
    renderApp('/orders/MK-1', { '/api/auth/me': customer, '/api/orders/MK-1': order('PREPARING') });
    await screen.findByRole('heading', { name: 'Your food is being cooked' });
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });
});

describe('ordering again', () => {
  const past = order('DELIVERED', { items: [line(1, 'Paneer Tikka', 5), line(2, 'Dal Makhani'), line(3, 'Old Dish')] });

  it('fills the cart with what can be ordered today and says what is missing', async () => {
    localStorage.setItem('mk_cart', JSON.stringify({ 1: 1, 4: 1 }));
    renderApp('/orders', {
      '/api/auth/me': customer,
      '/api/orders': page(past),
      '/api/dishes': page(dish(1, 'Paneer Tikka'), dish(2, 'Dal Makhani', { inStock: false }), dish(4, 'Naan')),
    });
    await click('Order again: MK-1');
    expect(await screen.findByText('Not available right now, so left out: Dal Makhani and Old Dish.')).toBeInTheDocument();
    expect(screen.getByText('You can order at most 2 of Paneer Tikka.')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('mk_cart'))).toEqual({ 1: 2, 4: 1 }); // the dish that was there stays
  });

  it('stays on the page when nothing is available', async () => {
    renderApp('/orders/MK-1', { '/api/auth/me': customer, '/api/orders/MK-1': past });
    await click('Order again: MK-1');
    expect(await screen.findByText('None of these dishes is available right now.')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('mk_cart'))).toEqual({});
  });
});

describe('pausing new orders', () => {
  const inMinutes = (minutes) => new Date(Date.now() + minutes * 60_000).toISOString();
  const open = { open: true, nextOpening: null, scheduledOrdersEnabled: false, pausedUntil: null };
  const API = { '/api/auth/me': admin, '/api/admin/orders': page() };

  it('pauses for half an hour and starts again', async () => {
    const until = inMinutes(30);
    const fetchMock = renderApp('/admin/orders', {
      ...API,
      '/api/restaurant/status': open,
      'PUT /api/admin/ordering-pause': { ...open, open: false, nextOpening: until, pausedUntil: until },
      'DELETE /api/admin/ordering-pause': open,
    });
    await click('Taking orders');
    await click('Pause for 30 minutes');
    const panel = within(await screen.findByRole('region', { name: 'New orders are paused' }));
    expect(panel.getByText('30')).toBeInTheDocument();
    expect(requests(fetchMock, 'PUT')).toEqual([['/api/admin/ordering-pause', { length: 'HALF_HOUR' }]]);
    await click('Take orders again now');
    expect(await screen.findByRole('button', { name: 'Taking orders' })).toBeInTheDocument();
    expect(requests(fetchMock, 'DELETE')).toHaveLength(1);
  });

  it('closes for the rest of the day, or says why not', async () => {
    let answer = reply(409, { code: 'ALREADY_CLOSED', message: 'The restaurant does not open again today.' });
    renderApp('/admin/orders', { ...API, '/api/restaurant/status': open, 'PUT /api/admin/ordering-pause': () => answer });
    await click('Taking orders');
    await click('Close for today');
    expect(await screen.findByRole('alert')).toHaveTextContent('does not open again today');
    answer = { ...open, open: false, nextOpening: '2027-01-05T05:30:00Z', pausedUntil: '2027-01-04T17:30:00Z' };
    await click('Close for today');
    expect(await screen.findByText(/order again from Tuesday.* 11:00 am/)).toBeInTheDocument();
  });

  it('tells customers when they can order again', async () => {
    const until = '2027-01-04T07:00:00Z';
    renderApp('/menu', { '/api/dishes': page(dish(1, 'Naan')), '/api/restaurant/status': { ...open, open: false, nextOpening: until, pausedUntil: until } });
    expect(await screen.findByText(/^On a short break\. Order again from 12:30 pm$/)).toBeInTheDocument();
  });

  it('notes on the board which new order its customer cancelled', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let board = page(order('PLACED'));
    renderApp('/admin/orders', {
      ...API,
      '/api/admin/orders': () => board,
      '/api/admin/orders/MK-1': { order: order('CANCELLED', { cancelledByCustomer: true }), history: [] },
    });
    await screen.findByRole('link', { name: 'MK-1' });
    board = page();
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(await screen.findByText(/Asha cancelled/)).toHaveTextContent('Asha cancelled MK-1. The dishes are back in stock.');
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(screen.getByRole('button', { name: 'Hide the note about MK-1' }));
    expect(screen.queryByText(/Asha cancelled/)).not.toBeInTheDocument();
  });
});
