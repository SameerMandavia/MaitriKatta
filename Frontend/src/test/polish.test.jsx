import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { restaurantData } from '../components/landing/RestaurantData.jsx';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const customer = { id: 7, name: 'Asha', phone: '+919800000001', email: null, role: 'CUSTOMER' };
const admin = { id: 1, name: 'Owner', phone: null, email: 'owner@example.com', role: 'ADMIN' };
const naan = { id: 1, name: 'Naan', description: '', pricePaise: 6000, veg: true, inStock: true, imageUrl: null, category: { slug: 'breads', name: 'Breads' } };
const order = (orderNumber, status, more) => ({
  orderNumber, status, placedAt: new Date().toISOString(), scheduledFor: null, estimatedMinutes: 35,
  items: [{ dishId: 1, name: 'Naan', veg: true, unitPricePaise: 6000, quantity: 4, lineTotalPaise: 24000 }],
  subtotalPaise: 24000, promoCode: 'SAVE', discountPaise: 4000, distanceKm: 2, deliveryFeePaise: 1000, gstRatePercent: 5, gstPaise: 1000, totalPaise: 22000,
  codPaymentStatus: 'PENDING', cancelReason: null, cancelledByCustomer: false, customerName: 'Asha', customerPhone: '+919800000001',
  deliveryAddress: 'Flat 1, Some Road', notes: null, statusHistory: [], review: null, ...more,
});
const loggedIn = () => localStorage.setItem('mk_logged_in', '1');
const robots = () => document.querySelector('meta[name=robots]')?.content;

afterEach(() => vi.useRealTimers());

describe('messages', () => {
  it('confirms a dish that was added, with a way to the cart', async () => {
    renderApp('/menu', { '/api/dishes': page(naan) });
    await userEvent.click(await screen.findByRole('button', { name: 'Add: Naan' }));
    expect(screen.getByText('Naan is in your cart')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'View cart' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Your cart' })).toBeInTheDocument();
    expect(screen.queryByText('Naan is in your cart')).not.toBeInTheDocument();
  });

  it('says when there is no connection', async () => {
    renderApp('/');
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => window.dispatchEvent(new Event('offline')));
    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
    online.mockReturnValue(true);
    act(() => window.dispatchEvent(new Event('online')));
    expect(screen.queryByText(/You are offline/)).not.toBeInTheDocument();
    online.mockRestore();
  });
});

describe('a page that fails', () => {
  it('offers to load it again instead of showing an error', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderApp('/menu', { '/api/dishes': page({ ...naan, category: null }) });
    expect(await screen.findByRole('heading', { name: 'Oops, we dropped a plate' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load the page again' })).toBeInTheDocument();
    quiet.mockRestore();
  });
});

describe('search engines', () => {
  it('describes the restaurant on the homepage and leaves out what is unknown', async () => {
    renderApp('/');
    await waitFor(() => expect(document.querySelector('script[type="application/ld+json"]')).toBeInTheDocument());
    expect(JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)).toMatchObject({ '@type': 'Restaurant', name: 'Maitri Katta', telephone: '+919800000001' });
    const data = restaurantData({ ...settings, restaurantPhone: null, restaurantLatitude: null }, 'https://food.example');
    expect(data).not.toHaveProperty('telephone');
    expect(data).not.toHaveProperty('geo');
    expect(data.menu).toBe('https://food.example/menu');
    expect(data.openingHoursSpecification).toHaveLength(12); // two shifts on six days
    expect(data.specialOpeningHoursSpecification).toHaveLength(1); // the holiday that is over is left out
  });

  it('cannot be tricked into ending the script by a setting', async () => {
    renderApp('/', { '/api/settings': { ...settings, restaurantName: '</script><img src=x>' } });
    await waitFor(() => expect(document.querySelector('script[type="application/ld+json"]')).toBeInTheDocument());
    const text = document.querySelector('script[type="application/ld+json"]').textContent;
    expect(text).not.toContain('<');
    expect(JSON.parse(text).name).toBe('</script><img src=x>');
  });

  it('keeps private pages out, and the menu in', async () => {
    renderApp('/cart', { '/api/dishes': page(naan) });
    await screen.findByRole('heading', { level: 1, name: 'Your cart' });
    expect(robots()).toBe('noindex');
    await userEvent.click(screen.getAllByRole('link', { name: 'View Menu' })[0]);
    await screen.findByRole('heading', { level: 1, name: 'Menu' });
    expect(robots()).toBeUndefined();
  });
});

describe('the bill', () => {
  it('has the prices, licence and tax number, and prints', async () => {
    loggedIn();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const delivered = order('MK-1', 'DELIVERED', { codPaymentStatus: 'COLLECTED', statusHistory: [{ status: 'DELIVERED', at: '2027-01-04T07:00:00Z' }] });
    renderApp('/orders/MK-1', { '/api/auth/me': customer, '/api/orders/MK-1': delivered, '/api/settings': { ...settings, gstin: '27ABCDE1234F1Z5' } });
    await userEvent.click(await screen.findByRole('link', { name: 'Bill' }));
    const bill = within(await screen.findByRole('article', { name: 'Bill' }));
    for (const text of ['FSSAI licence 12345678901234', 'GSTIN 27ABCDE1234F1Z5', '4 Jan 2027', 'Discount (SAVE)', '-₹40', 'GST on dishes (5%)', '₹220', 'Paid in cash on delivery.']) {
      expect(bill.getByText(text)).toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });

  it('waits until the order is delivered', async () => {
    loggedIn();
    renderApp('/admin/orders/MK-1/bill', { '/api/auth/me': admin, '/api/admin/orders/MK-1': { order: order('MK-1', 'PREPARING'), history: [] } });
    expect(await screen.findByText('The bill is ready once the order has been delivered.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Print/ })).not.toBeInTheDocument();
  });
});

describe('the dashboard', () => {
  it('tells about a new order on any page', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    loggedIn();
    let open = page(order('MK-1', 'PLACED'));
    renderApp('/admin/customers', { '/api/auth/me': admin, '/api/admin/customers': page(), '/api/admin/orders': () => open });
    expect(await screen.findByRole('link', { name: /Live orders.*1/ })).toBeInTheDocument();
    expect(screen.queryByText(/^New order:/)).not.toBeInTheDocument(); // it was there already
    open = page(order('MK-1', 'PLACED'), order('MK-2', 'PLACED'));
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(await screen.findByText('New order: 4 dishes, ₹220')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/admin/orders/MK-2'); // stays until it is seen
    expect(screen.getByRole('link', { name: /Live orders.*2/ })).toBeInTheDocument();
  });

  it('does not ask for a password when it is only offline', async () => {
    loggedIn();
    let answer = reply(503, { message: 'We could not reach the restaurant.' });
    renderApp('/admin/customers', { '/api/auth/me': () => answer, '/api/admin/customers': page(), '/api/admin/orders': page() });
    expect(await screen.findByRole('heading', { name: 'No connection' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    answer = admin;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'Overview' })).toBeInTheDocument();
  });
});
