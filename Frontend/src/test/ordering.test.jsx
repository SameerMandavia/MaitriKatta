import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { choose } from './controls.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const starters = { id: 1, name: 'Starters', slug: 'starters' };
const breads = { id: 2, name: 'Breads', slug: 'breads' };
const dish = (id, name, pricePaise, category, more) => ({
  id, name, description: `About ${name}`, pricePaise, veg: true, inStock: true, popular: false, imageUrl: '/x.jpg', category, ...more,
});
const MENU = {
  '/api/dishes': page(
    dish(1, 'Paneer Tikka', 24900, starters),
    dish(2, 'Chicken Tikka', 28900, starters, { veg: false }),
    dish(3, 'Garlic Naan', 6500, breads),
    dish(4, 'Lachha Paratha', 5000, breads, { inStock: false }),
  ),
};
const customer = { id: 7, name: 'Asha', phone: '+919800000001', email: null, role: 'CUSTOMER' };
const quote = (more) => ({
  items: [{ dishId: 1, name: 'Paneer Tikka', veg: true, unitPricePaise: 24900, quantity: 1, lineTotalPaise: 24900 }],
  subtotalPaise: 24900, promoCode: null, discountPaise: 0, distanceKm: null, distanceApproximate: null, deliveryFeePaise: null,
  gstRatePercent: 0, gstPaise: 0, totalPaise: 24900, minOrderValuePaise: 19900, amountToMinimumPaise: 0,
  estimatedDeliveryMinutes: 35, nextOpening: null, problems: [], ...more,
});
/** Prices the cart like the server does: the fee appears once there is an address. */
const answerQuote = ({ address, promoCode }) => {
  const discountPaise = promoCode === 'SAVE' ? 5000 : 0;
  const problems = promoCode && !discountPaise ? [{ code: 'PROMO_INVALID', message: 'This promo code is not valid.', dishId: null }] : [];
  return address
    ? quote({ problems, discountPaise, promoCode, distanceKm: 2.5, distanceApproximate: false, deliveryFeePaise: 2000, totalPaise: 26900 - discountPaise })
    : quote({ problems, discountPaise, promoCode, totalPaise: 24900 - discountPaise });
};
const placedOrder = {
  ...quote({ distanceKm: 2.5, deliveryFeePaise: 2000, totalPaise: 26900 }), orderNumber: 'MK-1', status: 'PLACED', scheduledFor: null,
  placedAt: new Date().toISOString(), statusHistory: [{ status: 'PLACED', at: new Date().toISOString() }], codPaymentStatus: 'PENDING', cancelReason: null,
  estimatedMinutes: 35, customerName: 'Asha', customerPhone: '+919800000001', deliveryAddress: 'Flat 1, Some Road, Pune 411001', notes: null,
};
const API = { ...MENU, '/api/auth/me': customer, 'POST /api/checkout/quote': answerQuote, 'POST /api/orders': reply(201, placedOrder), '/api/orders/MK-1': placedOrder };

const type = (name, text) => userEvent.type(screen.getByRole('textbox', { name }), text);
const click = async (name, role = 'button') => userEvent.click(await screen.findByRole(role, { name }));
const sent = (fetchMock, path) => fetchMock.mock.calls.filter(([url, { method }]) => method === 'POST' && url.endsWith(path));
const cart = (quantities) => localStorage.setItem('mk_cart', JSON.stringify(quantities));

describe('menu', () => {
  const names = () => screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);

  it('groups dishes by category and filters by category, diet, price and words', async () => {
    renderApp('/menu', MENU);
    await click('Breads');
    expect(screen.getByRole('region', { name: 'Breads' })).toHaveTextContent('Garlic Naan');
    await click('Starters');
    expect(names()).toEqual(['Paneer Tikka', 'Chicken Tikka']);
    await click('Non-veg');
    expect(names()).toEqual(['Chicken Tikka']);
    await click('Veg');
    expect(names()).toEqual(['Paneer Tikka']);
    await choose('Price', 'Up to ₹100');
    expect(names()).toEqual(['Garlic Naan', 'Lachha Paratha']);
    await userEvent.type(screen.getByRole('searchbox'), 'biryani');
    expect(screen.getByRole('heading', { name: 'No dish matches' })).toBeInTheDocument();
    await click('Clear filters');
    await userEvent.type(screen.getByRole('searchbox'), 'naan garlic');
    expect(names()).toEqual(['Garlic Naan']);
  });

  it('loads every page of a long menu', async () => {
    let calls = 0;
    renderApp('/menu', { '/api/dishes': () => ({ ...page(dish(++calls, `Dish ${calls}`, 5000, breads)), totalPages: 2 }) });
    expect(await screen.findByText('Dish 2')).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it('changes quantities up to the limit and keeps keyboard focus', async () => {
    renderApp('/menu', MENU);
    await screen.findByText('Free delivery today');
    await click('Breads');
    await click('Add: Garlic Naan');
    const card = within(screen.getByRole('region', { name: 'Breads' }));
    const more = card.getByRole('button', { name: 'One more Garlic Naan' });
    expect(more).toHaveFocus();
    await userEvent.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Cart, 2 items' })).toBeInTheDocument();
    await userEvent.click(card.getByRole('button', { name: 'One less Garlic Naan' }));
    await userEvent.click(card.getByRole('button', { name: 'One less Garlic Naan' }));
    expect(screen.getByRole('button', { name: 'Add: Garlic Naan' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Sold out: Lachha Paratha' })).toBeDisabled();
  });
});

describe('the order next to the menu', () => {
  const panel = () => within(screen.getByRole('region', { name: 'Your order' }));

  it('follows the menu, and leads to checkout once the order is large enough', async () => {
    renderApp('/menu', MENU);
    await click('Breads');
    await click('Add: Garlic Naan');
    expect(panel().getByText(/more to reach the ₹199 minimum/)).toBeInTheDocument();
    expect(panel().queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    await click('Starters');
    await click('Add: Paneer Tikka');
    expect(panel().getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('href', '/checkout');
  });

  it('takes a dish out and keeps the keyboard focus in the order', async () => {
    cart({ 1: 1, 3: 1 });
    renderApp('/menu', MENU);
    await screen.findByRole('region', { name: 'Your order' });
    await userEvent.click(panel().getByRole('button', { name: 'One less Garlic Naan' }));
    expect(panel().queryByText('Garlic Naan')).not.toBeInTheDocument();
    expect(panel().getByRole('heading', { name: 'Your order' })).toHaveFocus();
  });
});

describe('cart', () => {
  it('shows what is missing to the minimum and only then leads to checkout', async () => {
    cart({ 3: 1 });
    renderApp('/cart', MENU);
    expect(await screen.findByText(/Add ₹134 more to reach the ₹199 minimum/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
  });

  it('asks to remove dishes that are sold out or gone', async () => {
    cart({ 1: 1, 4: 1, 99: 1 });
    renderApp('/cart', MENU);
    await click('Remove unavailable dish');
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    await click('Remove Lachha Paratha');
    expect(screen.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('href', '/checkout');
  });

  it('suggests dishes that are in stock and not in the cart, and keeps them in place once added', async () => {
    cart({ 1: 1 });
    renderApp('/cart', MENU);
    const suggestions = within(await screen.findByRole('region', { name: 'Goes well with this' }));
    expect(suggestions.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Garlic Naan']);
    await userEvent.click(suggestions.getByRole('button', { name: 'Add: Garlic Naan' }));
    expect(suggestions.getByText('Garlic Naan')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Garlic Naan' })).toBeInTheDocument();
  });

  it('welcomes an empty cart', async () => {
    renderApp('/cart');
    expect(screen.getByRole('heading', { name: 'Nothing on your plate yet' })).toBeInTheDocument();
  });
});

describe('accounts', () => {
  it('logs in and returns to checkout', async () => {
    cart({ 1: 1 });
    renderApp('/checkout', { ...API, 'POST /api/auth/login': customer });
    expect(await screen.findByText(/Your cart is safe/)).toBeInTheDocument();
    await type('Mobile number', '9800000001');
    await userEvent.type(screen.getByLabelText('Password'), 'long-password');
    await click('Log in');
    expect(await screen.findByRole('heading', { name: 'Checkout' })).toBeInTheDocument();
  });

  it('lets a visitor log in over the cart and goes on to checkout', async () => {
    cart({ 1: 2 });
    const fetchMock = renderApp('/cart', { ...API, '/api/auth/me': reply(401, {}), 'POST /api/auth/login': customer });
    await userEvent.click((await screen.findAllByRole('link', { name: /Go to checkout/ }))[0]);
    const sheet = within(await screen.findByRole('dialog', { name: 'Almost there' }));
    expect(sheet.getByText('Your 2 dishes (₹498) are waiting.')).toBeInTheDocument();
    await userEvent.click(sheet.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Your cart' })).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('link', { name: /Go to checkout/ })[0]);
    await userEvent.click(screen.getByRole('radio', { name: 'Sign up' }));
    expect(screen.getByRole('textbox', { name: 'Your name' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Log in' }));
    await type('Mobile number', '9800000001');
    await userEvent.type(screen.getByLabelText('Password'), 'long-password');
    await click('Log in');
    expect(await screen.findByRole('heading', { level: 1, name: 'Checkout' })).toBeInTheDocument();
    expect(JSON.parse(sent(fetchMock, '/login')[0][1].body)).toEqual({ login: '9800000001', password: 'long-password' });
  });

  it('keeps where the customer was going when they change to signing up', async () => {
    cart({ 1: 1 });
    renderApp('/checkout', { ...API, '/api/auth/me': reply(401, {}), 'POST /api/auth/register': customer });
    await userEvent.click(await screen.findByRole('link', { name: 'Sign up' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Join the table' })).toBeInTheDocument();
    await type('Your name', 'Asha');
    await userEvent.click(screen.getByRole('textbox', { name: 'Mobile number' }));
    await userEvent.paste('+91 98000 00001');
    expect(screen.getByRole('textbox', { name: 'Mobile number' })).toHaveValue('98000 00001');
    const password = screen.getByLabelText('Password');
    await userEvent.type(password, 'long-password');
    expect(password).toHaveAttribute('type', 'password');
    await click('Show password');
    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('long-password');
    await userEvent.click(screen.getByRole('checkbox'));
    await click('Create account');
    expect(await screen.findByRole('heading', { level: 1, name: 'Checkout' })).toBeInTheDocument();
  });

  it('needs consent to sign up and shows what the server refuses', async () => {
    const fetchMock = renderApp('/signup', {
      'POST /api/auth/register': reply(409, { code: 'PHONE_TAKEN', message: 'Taken.', fieldErrors: { phone: 'This number already has an account.' } }),
    });
    await screen.findByRole('textbox', { name: 'Your name' });
    await type('Your name', 'Asha');
    await type('Mobile number', '9800000001');
    await userEvent.type(screen.getByLabelText(/^Password/), 'long-password');
    await click('Create account');
    expect(screen.getByRole('checkbox')).toHaveFocus();
    expect(sent(fetchMock, '/register')).toHaveLength(0);
    await userEvent.click(screen.getByRole('checkbox'));
    await click('Create account');
    expect(await screen.findByText('This number already has an account.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Mobile number' })).toHaveFocus();
  });

  it('stays logged in when the server could not end the session', async () => {
    localStorage.setItem('mk_logged_in', '1');
    renderApp('/profile', { ...API, 'POST /api/auth/logout': reply(500, {}) });
    await click('Log out');
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });
});

describe('checkout', () => {
  beforeEach(() => {
    localStorage.setItem('mk_logged_in', '1');
    cart({ 1: 1 });
  });
  const fillAddress = async () => {
    await type('Flat, house or building', 'Flat 1');
    await type('Street and area', 'Some Road');
    await type('City', 'Pune');
    await type('Pincode', '411001');
  };
  const checkFee = async () => {
    await screen.findByText('Total before delivery');
    await fillAddress();
    await click('Check delivery fee');
    return screen.findByRole('button', { name: 'Place order, ₹269 in cash' });
  };

  it('shows distance and fee before ordering, then places the order and empties the cart', async () => {
    const fetchMock = renderApp('/checkout', API);
    const place = await checkFee();
    expect(screen.getByText('Delivery (2.5 km)').parentElement).toHaveTextContent('₹20');
    await userEvent.click(place);
    expect(screen.getByRole('checkbox', { name: /I accept/ })).toHaveAccessibleDescription(/Please accept/);
    expect(sent(fetchMock, '/api/orders')).toHaveLength(0);
    await userEvent.click(screen.getByRole('checkbox', { name: /I accept/ }));
    await userEvent.click(place);
    expect(await screen.findByRole('heading', { name: 'Order placed' })).toBeInTheDocument();
    expect(await screen.findByText('Flat 1, Some Road, Pune 411001', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument();
    const [[, { body, headers }]] = sent(fetchMock, '/api/orders');
    expect(headers['Idempotency-Key']).toMatch(/^[a-f0-9]{32}$/);
    expect(JSON.parse(body)).toMatchObject({
      items: [{ dishId: 1, quantity: 1 }], expectedTotalPaise: 26900, consent: true,
      address: { line1: 'Flat 1', line2: 'Some Road', landmark: '', city: 'Pune', pincode: '411001' },
    });
  });

  it('asks for a new fee when the address changes', async () => {
    renderApp('/checkout', API);
    await checkFee();
    await type('Street and area', ' East');
    expect(screen.getByRole('button', { name: 'Check delivery fee' })).toBeInTheDocument();
    expect(screen.getByText('Total before delivery').parentElement).toHaveTextContent('₹249');
  });

  it('applies and removes a promo code', async () => {
    renderApp('/checkout', API);
    await screen.findByText('Total before delivery');
    await type('Promo code', 'nope{Enter}');
    expect(await screen.findByText('This promo code is not valid.')).toBeInTheDocument();
    await click('Remove');
    await type('Promo code', 'save');
    await click('Apply');
    expect(await screen.findByText('SAVE applied.')).toBeInTheDocument();
    expect(screen.getByText('Discount (SAVE)').parentElement).toHaveTextContent('₹50');
  });

  it('does not ask for the fee again when only the promo code is wrong', async () => {
    renderApp('/checkout', API);
    await checkFee();
    await type('Promo code', 'nope{Enter}');
    expect(await screen.findByRole('button', { name: 'Check again' })).toBeInTheDocument();
    expect(screen.getByText('promo code not valid')).toHaveTextContent('₹269');
    await click('Remove');
    expect(await screen.findByRole('button', { name: /^Place order, ₹269/ })).toBeInTheDocument();
  });

  it('repeats a failed order with the same key', async () => {
    let tries = 0;
    const fetchMock = renderApp('/checkout', { ...API, 'POST /api/orders': () => (tries++ ? reply(200, placedOrder) : reply(500, { message: 'Something went wrong.' })) });
    const place = await checkFee();
    await userEvent.click(screen.getByRole('checkbox', { name: /I accept/ }));
    await userEvent.click(place);
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
    await userEvent.click(screen.getByRole('button', { name: /^Place order/ }));
    await screen.findByRole('heading', { name: 'Order placed' });
    const keys = sent(fetchMock, '/api/orders').map(([, { headers }]) => headers['Idempotency-Key']);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it('shows the new total when prices changed, and keeps the cart', async () => {
    const fetchMock = renderApp('/checkout', { ...API, 'POST /api/orders': reply(409, { code: 'TOTAL_CHANGED', message: 'Prices or fees have changed.' }) });
    const place = await checkFee();
    await userEvent.click(screen.getByRole('checkbox', { name: /I accept/ }));
    const before = sent(fetchMock, '/quote').length;
    await userEvent.click(place);
    expect(await screen.findByRole('alert')).toHaveTextContent('Prices or fees have changed.');
    await waitFor(() => expect(sent(fetchMock, '/quote')).toHaveLength(before + 1));
    expect(screen.getByRole('link', { name: 'Cart, 1 item' })).toBeInTheDocument();
  });

  it('does not offer to order while there is a problem', async () => {
    renderApp('/checkout', { ...API, 'POST /api/checkout/quote': (body) => ({ ...answerQuote(body), problems: [{ code: 'CLOSED', message: 'The restaurant is closed.', dishId: null }] }) });
    expect(await screen.findByText(/^The restaurant is closed\./)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Place order/ })).not.toBeInTheDocument();
  });

  const closedQuote = (body) => ({
    ...answerQuote(body), nextOpening: '2027-01-04T05:30:00Z', problems: body.scheduledFor ? [] : [{ code: 'CLOSED', message: 'The restaurant is closed.', dishId: null }],
  });

  it('says on the button when it opens, instead of asking for an address in vain', async () => {
    let open = false;
    const closedStatus = { open: false, nextOpening: '2027-01-04T05:30:00Z', scheduledOrdersEnabled: false };
    renderApp('/checkout', { ...API, '/api/restaurant/status': closedStatus, 'POST /api/checkout/quote': (body) => (open ? answerQuote(body) : closedQuote(body)) });
    const button = await screen.findByRole('button', { name: 'Opens Monday, 11:00 am' });
    expect(screen.queryByRole('button', { name: 'Check delivery fee' })).not.toBeInTheDocument();
    open = true;
    await userEvent.click(button);
    expect(await screen.findByRole('button', { name: 'Check delivery fee' })).toBeInTheDocument();
  });

  it('leads to the delivery times while closed, when those are offered', async () => {
    renderApp('/checkout', {
      ...API, 'POST /api/checkout/quote': closedQuote, '/api/settings': { ...settings, scheduledOrdersEnabled: true }, '/api/restaurant/delivery-slots': ['2027-01-04T06:30:00Z'],
    });
    const times = await screen.findByRole('combobox', { name: 'Delivery time' });
    await vi.waitFor(async () => { // the times may still be loading
      await click('Choose a delivery time');
      expect(times).toHaveFocus();
    });
    await userEvent.click(times);
    await userEvent.click(screen.getByRole('option', { name: /Monday/ }));
    expect(await screen.findByRole('button', { name: 'Check delivery fee' })).toBeInTheDocument();
  });

  it('does not lead from the cart to checkout while closed', async () => {
    cart({ 1: 1 });
    renderApp('/cart', { ...API, '/api/restaurant/status': { open: false, nextOpening: '2027-01-04T05:30:00Z', scheduledOrdersEnabled: false } });
    expect(await screen.findByText(/Your cart is kept until then/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
  });

  it('offers delivery times only when scheduling is on', async () => {
    renderApp('/checkout', { ...API, '/api/settings': { ...settings, scheduledOrdersEnabled: true }, '/api/restaurant/delivery-slots': ['2027-01-04T05:30:00Z'] });
    await userEvent.click(await screen.findByRole('combobox', { name: 'Delivery time' }));
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(2);
  });

  it('asks to log in again when the session has ended', async () => {
    renderApp('/checkout', { ...API, 'POST /api/checkout/quote': reply(401, { message: 'Please log in to continue.' }) });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });
});

describe('tracking', () => {
  beforeEach(() => localStorage.setItem('mk_logged_in', '1'));
  afterEach(() => vi.useRealTimers());
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
  const asked = (fetchMock, path) => fetchMock.mock.calls.filter(([url]) => new URL(url).pathname === path).length;
  const heading = (name) => screen.findByRole('heading', { level: 1, name });

  it('follows the order by itself and stops asking once it is delivered', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const statuses = ['PLACED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    const fetchMock = renderApp('/orders/MK-1', { ...API, '/api/orders/MK-1': () => ({ ...placedOrder, status: statuses.length > 1 ? statuses.shift() : statuses[0] }) });
    await heading('We have your order');
    expect(screen.getByText(/About 35 minutes to go/)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    await heading('On its way to you');
    expect(within(screen.getByRole('list', { name: 'Progress' })).getByText('On its way').closest('li')).toHaveAttribute('aria-current', 'step');
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    await heading('Enjoy your food');
    const before = asked(fetchMock, '/api/orders/MK-1');
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(asked(fetchMock, '/api/orders/MK-1')).toBe(before);
  });

  it('lists the steps below each other on phones', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    renderApp('/orders/MK-1', { ...API, '/api/orders/MK-1': { ...placedOrder, status: 'PREPARING' } });
    const steps = within(await screen.findByRole('list', { name: 'Progress' })).getAllByRole('listitem');
    expect(steps).toHaveLength(4);
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(steps[1]).toHaveTextContent('Cooking');
    expect(screen.getByText('Order MK-1')).toBeInTheDocument();
  });

  it('tries again when an answer broke off', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let tries = 0;
    renderApp('/orders/MK-1', { ...API, '/api/orders/MK-1': () => (tries++ ? placedOrder : reply(200, null)) });
    await waitFor(() => expect(tries).toBe(1));
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(await screen.findByRole('heading', { name: 'We have your order' })).toBeInTheDocument();
  });

  it('gives a number to call when the order is late', async () => {
    renderApp('/orders/MK-1', { ...API, '/api/orders/MK-1': { ...placedOrder, status: 'PREPARING', placedAt: minutesAgo(50) } });
    expect(await screen.findByText('This is taking longer than we planned.')).toBeInTheDocument();
    expect(screen.getByText(/Ask us how it is going/)).toHaveTextContent('+91 98000 00001');
  });

  it('says why an order was cancelled', async () => {
    renderApp('/orders/MK-1', { ...API, '/api/orders/MK-1': { ...placedOrder, status: 'CANCELLED', cancelReason: 'Gas ran out' } });
    await heading('Order cancelled');
    expect(screen.getByText('Reason: Gas ran out')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Progress' })).not.toBeInTheDocument();
  });

  it('lists running orders before past ones', async () => {
    renderApp('/', { ...API, '/api/orders': page({ ...placedOrder, status: 'PREPARING' }, { ...placedOrder, orderNumber: 'MK-0', status: 'DELIVERED' }) });
    await click('My orders', 'link');
    const now = await screen.findByRole('region', { name: 'Happening now' });
    expect(within(now).getByRole('link', { name: 'Track order MK-1' })).toHaveAttribute('href', '/orders/MK-1');
    expect(within(screen.getByRole('region', { name: 'Past orders' })).getByRole('link', { name: 'MK-0' })).toHaveAttribute('href', '/orders/MK-0');
  });

  it('welcomes customers without orders', async () => {
    renderApp('/orders', { ...API, '/api/orders': page() });
    expect(await screen.findByText('Your first plate is waiting')).toBeInTheDocument();
  });
});
