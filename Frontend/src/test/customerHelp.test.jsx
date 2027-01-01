import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { describe as sentence } from '../admin/activity.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

const admin = { id: 1, name: 'Owner', phone: null, email: 'owner@example.com', role: 'ADMIN' };
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));
const sent = (fetchMock, method, path) => fetchMock.mock.calls
  .filter(([url, options]) => options?.method === method && new URL(url).pathname === path).map(([, { body }]) => body && JSON.parse(body));

describe('helping a customer', () => {
  const asha = { id: 5, name: 'Asha', maskedPhone: '••••••0001', joinedAt: '2026-12-01T06:30:00Z', orders: 1, cancelledOrders: 0, spentPaise: 30000, lastOrderAt: null, blocked: false, blockedReason: null };
  const open = (more) => renderApp('/admin/customers/5', { '/api/auth/me': admin, '/api/admin/customers/5': asha, '/api/admin/orders': page(), ...more });

  it('blocks with a reason, and unblocks', async () => {
    let now = asha;
    const url = '/api/admin/customers/5/block';
    const fetchMock = open({
      '/api/admin/customers/5': () => now,
      [`PUT ${url}`]: ({ reason }) => (now = { ...asha, blocked: true, blockedReason: reason }),
      [`DELETE ${url}`]: () => (now = asha),
    });
    await click('Block…');
    await click('Block');
    const reason = screen.getByRole('textbox', { name: /Reason/ });
    expect(reason).toHaveAccessibleDescription('Say why you block this customer.');
    expect(sent(fetchMock, 'PUT', url)).toEqual([]);
    await userEvent.type(reason, 'Three fake orders');
    await click('Block');
    expect(await screen.findByRole('heading', { name: 'This customer is blocked' })).toBeInTheDocument();
    expect(screen.getByText('Three fake orders')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Cannot log in?' })).not.toBeInTheDocument();
    await click('Unblock');
    expect(await screen.findByRole('button', { name: 'Block…' })).toBeInTheDocument();
  });

  it('shows a code to read out, after asking to call back first', async () => {
    const fetchMock = open({ 'POST /api/admin/customers/5/login-code': { code: '481205' } });
    await click('Make a code');
    await click('Not now');
    expect(sent(fetchMock, 'POST', '/api/admin/customers/5/login-code')).toHaveLength(0);
    await click('Make a code');
    await click('I called, make a code');
    expect(await screen.findByText('481 205')).toBeInTheDocument();
  });

  it('does not show a code that went out as a text message', async () => {
    open({ '/api/settings': { ...settings, phoneCodes: true }, 'POST /api/admin/customers/5/login-code': { code: null } });
    await click('Text a code');
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Text a code' }));
    expect(await screen.findByText(/The code is on its way/)).toBeInTheDocument();
  });

  it('lists who is blocked', async () => {
    const fetchMock = renderApp('/admin/customers', { '/api/auth/me': admin, '/api/admin/customers': page({ ...asha, blocked: true }) });
    expect(within(await screen.findByRole('list', { name: 'Customers' })).getByText('Blocked')).toBeInTheDocument();
    await click('Blocked');
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url.includes('blocked=true'))).toBe(true));
  });
});

describe('an order by phone', () => {
  const URL_ = '/api/admin/phone-orders';
  const dish = (id, name, pricePaise) => ({ id, name, pricePaise, veg: true, inStock: true, imageUrl: null, category: { slug: 'sweets', name: 'Sweets' } });
  const home = { line1: 'Flat 9', line2: 'MG Road', landmark: null, city: 'Pune', pincode: '411001' };
  const nobody = { customerId: null, name: null, blocked: false, addresses: [], lastAddress: null };
  const quote = ({ items, address }, problems = []) => ({
    items: [], subtotalPaise: items[0].quantity * 9000, promoCode: null, discountPaise: 0, distanceKm: address ? 2 : null, deliveryFeePaise: address ? 1000 : null,
    gstRatePercent: 0, gstPaise: 0, totalPaise: items[0].quantity * 9000 + (address ? 1000 : 0), estimatedDeliveryMinutes: 35, problems,
  });
  const open = (caller, more) => renderApp('/admin/orders/new', {
    '/api/auth/me': admin, '/api/dishes': page(dish(3, 'Rasmalai', 9000), dish(4, 'Kulfi', 8000)),
    [`POST ${URL_}/caller`]: { ...nobody, ...caller }, [`POST ${URL_}/quote`]: (body) => quote(body), [`POST ${URL_}`]: { orderNumber: 'MK-9' },
    '/api/admin/orders/MK-9': reply(404, { message: 'This order does not exist.' }), ...more,
  });
  const type = async (name, text) => userEvent.type(await screen.findByRole('textbox', { name }), text);
  const addRasmalai = async () => {
    await screen.findByRole('button', { name: /Rasmalai/ });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Which dish?' }), 'rasm{Enter}');
  };

  it('fills in who calls and where they live, and places the order', async () => {
    const fetchMock = open({ customerId: 5, name: 'Asha', addresses: [{ id: 1, label: 'Home', address: home }] });
    await type('Mobile number', '9800000001');
    expect(await screen.findByDisplayValue('Asha')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Home/ })).toBeChecked();
    await addRasmalai();
    await click('One more Rasmalai');
    await click('Place order, ₹190 in cash');
    await waitFor(() => expect(sent(fetchMock, 'POST', URL_)).toHaveLength(1));
    expect(sent(fetchMock, 'POST', URL_)[0]).toMatchObject({ name: 'Asha', phone: '9800000001', items: [{ dishId: 3, quantity: 2 }], address: { line1: 'Flat 9' }, expectedTotalPaise: 19000 });
    const [, { headers }] = fetchMock.mock.calls.find(([url, options]) => options?.method === 'POST' && url.endsWith(URL_));
    expect(headers['Idempotency-Key']).toMatch(/^[a-f0-9]{32}$/);
    expect(await screen.findByText('This order does not exist.')).toBeInTheDocument(); // moved on without a question
  });

  it('checks the fee of a typed address first, and lets staff go past the opening hours', async () => {
    const fetchMock = open({}, { [`POST ${URL_}/quote`]: (body) => quote(body, [{ code: 'CLOSED', message: 'We are closed now.' }]) });
    await click('Check delivery fee');
    expect(await screen.findByText('Add a dish first.')).toBeInTheDocument();
    await type('Mobile number', '9800000001');
    expect(await screen.findByText('First order with this number.')).toBeInTheDocument();
    await type('Name', 'Ravi');
    await addRasmalai();
    for (const [name, text] of [[/^Flat/, 'Flat 2'], [/^Street/, 'MG Road'], ['City', 'Pune'], ['Pincode', '411001']]) await type(name, text);
    await click('Check delivery fee');
    await screen.findByRole('button', { name: 'Place order, ₹100 in cash' });
    expect(screen.getByText(/Customers could not order this, but you can/)).toBeInTheDocument();
    await type('Pincode', '{Backspace}2'); // another place has another fee
    await click('Check delivery fee');
    await click('Place order, ₹100 in cash');
    await waitFor(() => expect(sent(fetchMock, 'POST', URL_)).toHaveLength(1));
    expect(sent(fetchMock, 'POST', URL_)[0].address.pincode).toBe('411002');
  });

  it('stops for a blocked number and for what cannot be cooked', async () => {
    const fetchMock = open({ customerId: 5, name: 'Asha', blocked: true, addresses: [{ id: 1, label: 'Home', address: home }] },
      { [`POST ${URL_}/quote`]: (body) => quote(body, [{ code: 'INSUFFICIENT_STOCK', message: 'Only 1 left.', dishId: 3 }]) });
    await type('Mobile number', '9800000001');
    expect(await screen.findByText('This number is blocked.')).toBeInTheDocument();
    await addRasmalai();
    expect(await screen.findByText('Only 1 left.')).toBeInTheDocument();
    await click('Check delivery fee');
    expect(sent(fetchMock, 'POST', URL_)).toEqual([]);
  });
});

it('reads well in the activity log', () => {
  const words = (action, entityId) => {
    const { before, name, after } = sentence({ action, entityId, oldValue: null, newValue: null });
    return [before, name, after].filter(Boolean).join(' ');
  };
  expect(words('ORDER_TAKEN_BY_PHONE', 'MK-1')).toBe('took order MK-1 by phone');
  expect(words('CUSTOMER_BLOCKED', '5')).toBe('blocked customer 5');
  expect(words('CUSTOMER_LOGIN_CODE', '5')).toBe('gave a login code to customer 5');
});
