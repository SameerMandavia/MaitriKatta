import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { page, renderApp, reply } from './renderApp.jsx';

const customer = { id: 7, name: 'Asha Patil', phone: '+919800000001', email: null, role: 'CUSTOMER' };
const line = { dishId: 1, name: 'Paneer Tikka', veg: true, unitPricePaise: 24900, quantity: 1, lineTotalPaise: 24900 };
const delivered = {
  orderNumber: 'MK-1', status: 'DELIVERED', placedAt: new Date().toISOString(), scheduledFor: null, estimatedMinutes: 35, items: [line],
  subtotalPaise: 24900, promoCode: null, discountPaise: 0, distanceKm: 2.5, deliveryFeePaise: 2000, gstRatePercent: 0, gstPaise: 0,
  totalPaise: 26900, codPaymentStatus: 'COLLECTED', cancelReason: null, customerName: 'Asha', customerPhone: '+919800000001',
  deliveryAddress: 'Flat 1', notes: null, statusHistory: [], review: null,
};
const place = (line1) => ({ line1, line2: 'Some Road', landmark: null, city: 'Pune', pincode: '411001' });
const home = { id: 1, label: 'Home', address: place('Flat 1'), preferred: true };
const work = { id: 2, label: null, address: place('Office 9'), preferred: false };
const API = { '/api/auth/me': customer, '/api/account/addresses': [home, work], '/api/orders': page(delivered) };
const sent = (fetchMock, method, path) => fetchMock.mock.calls
  .filter(([url, options]) => options.method === method && new URL(url).pathname === path).map(([, { body }]) => body && JSON.parse(body));
const click = async (name, role = 'button') => userEvent.click(await screen.findByRole(role, { name }));
const type = (name, text) => userEvent.type(screen.getByRole('textbox', { name }), text);

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

describe('rating an order', () => {
  it('needs stars, then thanks the customer, who can change it', async () => {
    let review = null;
    const fetchMock = renderApp('/orders/MK-1', {
      ...API,
      '/api/orders/MK-1': () => ({ ...delivered, review }),
      'PUT /api/orders/MK-1/review': (body) => { review = body; return { ...delivered, review }; },
    });
    await click('Send rating');
    expect(screen.getByRole('alert')).toHaveTextContent('Choose 1 to 5 stars.');
    await click('4 stars', 'radio');
    await type(/Tell us more/, 'Hot and fresh');
    await click('Send rating');
    expect(await screen.findByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument();
    expect(screen.getByText('“Hot and fresh”')).toBeInTheDocument();
    expect(sent(fetchMock, 'PUT', '/api/orders/MK-1/review')).toEqual([{ rating: 4, comment: 'Hot and fresh' }]);
    await click('Change my rating');
    expect(screen.getByRole('radio', { name: '4 stars' })).toBeChecked();
  });

  it('is asked for in the list of past orders', async () => {
    renderApp('/orders', { ...API, '/api/orders': page(delivered, { ...delivered, orderNumber: 'MK-0', review: { rating: 5, comment: null } }) });
    expect(await screen.findByText('How was it?')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeInTheDocument();
  });
});

describe('profile', () => {
  it('changes the name everywhere', async () => {
    const fetchMock = renderApp('/profile', { ...API, 'PATCH /api/account': ({ name }) => ({ ...customer, name }) });
    await click('Edit');
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await userEvent.clear(name);
    await click('Save name');
    expect(name).toHaveAccessibleDescription('Enter your name.');
    await userEvent.type(name, 'Meera');
    await click('Save name');
    expect(await screen.findByRole('heading', { level: 1, name: 'Meera' })).toBeInTheDocument();
    expect(await screen.findByText('Your name is saved.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
    expect(sent(fetchMock, 'PATCH', '/api/account')).toEqual([{ name: 'Meera' }]);
  });

  it('adds, prefers and deletes addresses', async () => {
    const fetchMock = renderApp('/profile', {
      ...API,
      'POST /api/account/addresses': reply(400, { message: 'Check.', fieldErrors: { 'address.city': 'Unknown city.' } }),
      'PUT /api/account/addresses/2': [{ ...work, preferred: true }, { ...home, preferred: false }],
      'DELETE /api/account/addresses/1': [{ ...work, preferred: true }],
    });
    await click('Add an address');
    await type('Flat, house or building', 'Flat 5');
    await type('Street and area', 'Lake Road');
    await type('City', 'Pune');
    await type('Pincode', '4110');
    await click('Save address');
    expect(screen.getByRole('textbox', { name: 'Pincode' })).toHaveAccessibleDescription('Enter a 6-digit pincode.');
    await type('Pincode', '01');
    await click('Save address');
    expect(await screen.findByText('Unknown city.')).toBeInTheDocument();
    await click('Close without saving');
    await click('More for Office 9');
    await click('Use first at checkout');
    await click('More for Home');
    await click('Delete');
    expect(sent(fetchMock, 'DELETE', '/api/account/addresses/1')).toHaveLength(0);
    await click('Delete address');
    expect(await screen.findByRole('heading', { name: 'Office 9' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Home' })).not.toBeInTheDocument();
  });

  it('leads to the last order', async () => {
    renderApp('/profile', { ...API, '/api/orders': { ...page(delivered), totalItems: 14 } });
    expect(await screen.findByRole('link', { name: /^14 orders/ })).toHaveAttribute('href', '/orders');
    expect(screen.getByRole('link', { name: 'Paneer Tikka' })).toHaveAttribute('href', '/orders/MK-1');
    expect(screen.getByRole('button', { name: 'Order again: MK-1' })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('#main img[src$="/x.jpg"]')).toBeInTheDocument()); // the photo of the dish
    expect(await screen.findByRole('link', { name: /^2 addresses/ })).toHaveTextContent('Home is used first');
  });

  it('invites to a first order', async () => {
    renderApp('/profile', { ...API, '/api/orders': page(), '/api/account/addresses': [] });
    expect(await screen.findByText('Your first plate is waiting.')).toBeInTheDocument();
  });

  it('follows an order that is on its way', async () => {
    renderApp('/profile', { ...API, '/api/orders': page({ ...delivered, status: 'OUT_FOR_DELIVERY' }) });
    expect(await screen.findByRole('heading', { name: 'Happening now' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Track order' })).toHaveAttribute('href', '/orders/MK-1');
    expect(screen.queryByRole('button', { name: /^Order again/ })).not.toBeInTheDocument();
  });

  it('deletes the account only with the right password', async () => {
    renderApp('/profile', {
      ...API,
      'POST /api/account/delete': ({ password }) => (password === 'right-password' ? {} : reply(400, { message: 'Check.', fieldErrors: { password: 'This password is not correct.' } })),
    });
    await click('Delete my account');
    await userEvent.type(screen.getByLabelText('Your password'), 'wrong');
    await click('Delete my account for good');
    expect(await screen.findByText('This password is not correct.')).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Your password'));
    await userEvent.type(screen.getByLabelText('Your password'), 'right-password');
    await click('Delete my account for good');
    expect(await screen.findByRole('heading', { name: 'Your account is deleted' })).toBeInTheDocument();
    expect(await screen.findAllByRole('link', { name: 'Log in' })).not.toHaveLength(0);
  });
});

describe('checkout with saved addresses', () => {
  const quote = ({ address }) => ({
    items: [line], subtotalPaise: 24900, promoCode: null, discountPaise: 0, distanceKm: address ? 2.5 : null, distanceApproximate: false,
    deliveryFeePaise: address ? 2000 : null, gstRatePercent: 0, gstPaise: 0, totalPaise: address ? 26900 : 24900, estimatedDeliveryMinutes: 35, problems: [],
  });
  const CHECKOUT = { ...API, 'POST /api/checkout/quote': quote, 'POST /api/orders': reply(201, delivered), '/api/orders/MK-1': delivered };
  beforeEach(() => localStorage.setItem('mk_cart', JSON.stringify({ 1: 1 })));

  it('shows the fee for the preferred address at once and follows the choice', async () => {
    const fetchMock = renderApp('/checkout', CHECKOUT);
    await screen.findByRole('button', { name: 'Place order, ₹269 in cash' });
    expect(screen.queryByRole('textbox', { name: 'City' })).not.toBeInTheDocument();
    await click(/Office 9/, 'radio');
    await userEvent.click(screen.getByRole('checkbox'));
    await click('Place order, ₹269 in cash');
    await screen.findByRole('heading', { name: 'How was it?' });
    expect(sent(fetchMock, 'POST', '/api/orders')[0].address).toMatchObject({ line1: 'Office 9', landmark: '' });
  });

  it('saves a new address on request', async () => {
    const fetchMock = renderApp('/checkout', { ...CHECKOUT, '/api/account/addresses': [], 'POST /api/account/addresses': [home] });
    await screen.findByText('Total before delivery');
    await type('Flat, house or building', 'Flat 5');
    await type('Street and area', 'Lake Road');
    await type('City', 'Pune');
    await type('Pincode', '411001');
    await click('Save this address for next time', 'checkbox');
    await click('Check delivery fee');
    await userEvent.click(within(await screen.findByRole('region', { name: 'Your order' })).getByRole('checkbox'));
    await click('Place order, ₹269 in cash');
    await screen.findByRole('heading', { name: 'How was it?' });
    expect(sent(fetchMock, 'POST', '/api/account/addresses')).toEqual([{ address: { line1: 'Flat 5', line2: 'Lake Road', landmark: '', city: 'Pune', pincode: '411001' } }]);
  });
});
