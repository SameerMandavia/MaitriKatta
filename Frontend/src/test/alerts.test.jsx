import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, renderApp, reply } from './renderApp.jsx';

const { ring } = vi.hoisted(() => ({ ring: vi.fn() }));
vi.mock('../admin/newOrderSound.js', () => ({ allowSound: async () => {}, playNewOrderSound: ring }));

const admin = { id: 1, name: 'Owner', phone: null, email: 'owner@example.com', role: 'ADMIN' };
const order = (orderNumber) => ({
  orderNumber, status: 'PLACED', placedAt: new Date().toISOString(), scheduledFor: null, estimatedMinutes: 35,
  items: [{ dishId: 1, name: 'Naan', veg: true, unitPricePaise: 6000, quantity: 4, lineTotalPaise: 24000 }],
  totalPaise: 24000, codPaymentStatus: 'PENDING', cancelledByCustomer: false, customerName: 'Asha', notes: null,
});
const categories = page({ id: 1, name: 'Breads', slug: 'breads' });
const API = { '/api/auth/me': admin, '/api/admin/orders': page(), '/api/admin/categories': categories, '/api/admin/dishes': page() };
const sent = (fetchMock, method, path) => fetchMock.mock.calls.filter(([url, options]) => options.method === method && new URL(url).pathname === path).map(([, { body }]) => body && JSON.parse(body));
const click = async (name, role = 'button') => userEvent.click(await screen.findByRole(role, { name }));

beforeEach(() => {
  localStorage.setItem('mk_logged_in', '1');
  ring.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete navigator.serviceWorker;
});

describe('the sound for new orders', () => {
  it('repeats until somebody touches the dashboard', async () => {
    let orders = page();
    renderApp('/admin/orders', { ...API, '/api/admin/orders': () => orders });
    await click('Turn on sound for new orders');
    await screen.findByText('New orders land here.');
    ring.mockClear();
    vi.useFakeTimers();
    orders = page(order('MK-1'));
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => vi.advanceTimersByTimeAsync(100));
    expect(ring).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Tap anywhere to stop the sound.')).toBeInTheDocument();
    await act(async () => vi.advanceTimersByTimeAsync(16_000));
    expect(ring).toHaveBeenCalledTimes(3);
    fireEvent.pointerDown(document.body);
    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(ring).toHaveBeenCalledTimes(3);
    expect(screen.queryByText('Tap anywhere to stop the sound.')).not.toBeInTheDocument();
  });

  it('stops when the order was taken care of on another device', async () => {
    let orders = page();
    renderApp('/admin/orders', { ...API, '/api/admin/orders': () => orders });
    await click('Turn on sound for new orders');
    await screen.findByText('New orders land here.');
    ring.mockClear();
    vi.useFakeTimers();
    orders = page(order('MK-1'));
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => vi.advanceTimersByTimeAsync(100));
    orders = page();
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(ring).toHaveBeenCalledTimes(1);
  });
});

describe('alerts on a closed dashboard', () => {
  const phone = (existing = null) => {
    const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/1', unsubscribe: vi.fn(async () => true) };
    let current = existing && subscription;
    const pushManager = {
      getSubscription: async () => current,
      subscribe: vi.fn(async () => { current = subscription; return subscription; }),
    };
    vi.stubGlobal('PushManager', class {});
    const registration = { pushManager };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { ready: Promise.resolve(registration), getRegistration: async () => registration, register: async () => registration, addEventListener() {}, removeEventListener() {} },
    });
    return { subscription, pushManager };
  };
  const permission = (answer) => vi.stubGlobal('Notification', { requestPermission: async () => answer });
  const SERVER = { ...API, '/api/admin/push': { publicKey: 'BAQ' }, 'POST /api/admin/push': reply(204, null) };

  it('turns them on for this device, and off again', async () => {
    const { subscription, pushManager } = phone();
    permission('granted');
    const fetchMock = renderApp('/admin/orders', SERVER);
    await click('Alert me when this is closed');
    const on = await screen.findByRole('button', { name: 'Alerts are on, also when closed', pressed: true });
    expect(pushManager.subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: new Uint8Array([4, 4]) });
    expect(sent(fetchMock, 'POST', '/api/admin/push')).toEqual([{ endpoint: subscription.endpoint }]);
    await userEvent.click(on);
    expect(await screen.findByRole('button', { name: 'Alert me when this is closed', pressed: false })).toBeInTheDocument();
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it('explains what to do when notifications are blocked', async () => {
    phone();
    permission('denied');
    renderApp('/admin/orders', SERVER);
    await click('Alert me when this is closed');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Allow them in the settings/);
  });

  it('does not promise alerts that the server did not accept', async () => {
    const { subscription } = phone();
    permission('granted');
    renderApp('/admin/orders', { ...SERVER, 'POST /api/admin/push': reply(500, { message: 'Something went wrong.' }) });
    await click('Alert me when this is closed');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it('is not offered when the server has no keys', async () => {
    phone();
    const fetchMock = renderApp('/admin/orders', { ...API, '/api/admin/push': { publicKey: null } });
    await waitFor(() => expect(sent(fetchMock, 'GET', '/api/admin/push')).toHaveLength(1));
    expect(screen.queryByRole('button', { name: /when this is closed/ })).not.toBeInTheDocument();
  });

  it('ends the alerts when logging out', async () => {
    const { subscription } = phone(true);
    renderApp('/admin/orders', { ...SERVER, 'POST /api/auth/logout': reply(204, null) });
    await screen.findByRole('button', { name: 'Alerts are on, also when closed' });
    await click('Log out');
    await waitFor(() => expect(subscription.unsubscribe).toHaveBeenCalled());
  });
});

describe('forms with unsaved changes', () => {
  const leaveAndStay = async (field, link) => {
    await userEvent.type(await screen.findByRole('textbox', { name: field }), 'Zzz');
    await click(link, 'link');
    await click('Keep editing');
    expect(screen.getByRole('textbox', { name: field }).value).toMatch(/zzz$/i);
  };

  it.each([
    ['/admin/menu/new', 'Name', 'Offers'],
    ['/admin/offers/new', 'Title', 'Menu'],
    ['/admin/offers/codes/new', 'Code', 'Menu'],
    ['/admin/reviews/quotes', 'What they said', 'Menu'],
  ])('%s asks before they are lost', async (path, field, link) => {
    renderApp(path, { ...API, '/api/admin/testimonials': [] });
    await leaveAndStay(field, link);
  });

  it('does not ask after saving', async () => {
    const promo = { id: 3, code: 'NEW10', discountType: 'PERCENT', percentOff: '10', flatOffPaise: null, minOrderPaise: 0, usageLimit: null, usedCount: 0, expiresAt: null, active: true };
    const fetchMock = renderApp('/admin/offers/codes/new', { ...API, 'POST /api/admin/promo-codes': promo, '/api/admin/promo-codes': page(promo), '/api/admin/offers': page() });
    await userEvent.type(await screen.findByRole('textbox', { name: 'Code' }), 'NEW10');
    await userEvent.type(screen.getByRole('textbox', { name: 'Percentage' }), '10');
    await click('Add promo code');
    expect(await screen.findByText('The promo code NEW10 was added.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/promo-codes')).toHaveLength(1);
  });

  it('starts over from what was saved', async () => {
    const dish = { id: 5, name: 'Naan', description: '', pricePaise: 6000, veg: true, category: { id: 1, name: 'Breads' }, stockQuantity: 9, lowStockThreshold: 5, popular: false, active: true, imageUrl: null };
    renderApp('/admin/menu/5', { ...API, '/api/admin/dishes/5': dish, 'PUT /api/admin/dishes/5': (body) => ({ ...dish, name: body.name }), '/api/admin/stock-movements': page() });
    await userEvent.type(await screen.findByRole('textbox', { name: 'Name' }), ' bread');
    await click('Save dish');
    await screen.findByText('Saved.');
    await click('Offers', 'link');
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
