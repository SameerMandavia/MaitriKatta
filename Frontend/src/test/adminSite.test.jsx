import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { deliverySteps } from '../admin/DeliveryPage.jsx';
import { codeState, offerState } from '../admin/offers.js';
import { choose, pickDay, pickTime } from './controls.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const offer = (more) => ({
  id: 1, title: 'Family night', description: '', discountText: '20% off', pricePaise: null, imageUrl: null,
  startsAt: '2020-01-01T00:00:00+05:30', endsAt: '2099-01-31T18:29:59Z', active: true, ...more,
});
const promo = (more) => ({
  id: 5, code: 'TEST10', discountType: 'PERCENT', percentOff: 10, flatOffPaise: null, minOrderPaise: 19900, usageLimit: null, usedCount: 3, expiresAt: null, active: true, ...more,
});
const review = (more) => ({
  id: 7, orderNumber: 'MK-1', customerName: 'Asha Patil', rating: 5, comment: 'Hot and fresh', status: 'PENDING', updatedAt: '2027-01-04T06:30:00.123456Z', ...more,
});
const full = { ...settings, deliveryFeePerKmPaise: 1000, gstRatePercent: 0, gstin: null };
const API = { '/api/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'ADMIN' }, '/api/settings': full };
const sent = (fetchMock, method, path) => fetchMock.mock.calls
  .filter(([url, options]) => options.method === method && new URL(url).pathname === path)
  .map(([, { body }]) => (typeof body === 'string' ? JSON.parse(body) : body));
const click = async (name, role = 'button') => userEvent.click(await screen.findByRole(role, { name }));
const box = (name) => screen.getByRole('textbox', { name });
const type = (name, text) => userEvent.type(box(name), text);
const retype = async (name, text) => { await userEvent.clear(box(name)); await type(name, text); };

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

describe('offers and promo codes', () => {
  it('knows where each one stands', () => {
    const now = new Date('2027-01-10T00:00:00Z');
    expect(offerState(offer(), now)).toBe('ON');
    expect(offerState(offer({ startsAt: '2027-01-11T00:00:00Z' }), now)).toBe('SOON');
    expect(offerState(offer({ active: false }), now)).toBe('OFF');
    expect(offerState(offer({ endsAt: '2027-01-10T00:00:00Z' }), now)).toBe('ENDED');
    expect(codeState(promo({ usageLimit: 3 }), now)).toBe('USED_UP');
    expect(codeState(promo({ expiresAt: '2027-01-10T00:00:00Z' }), now)).toBe('ENDED');
    expect(codeState(promo({ active: false }), now)).toBe('OFF');
  });

  it('lists both and switches them off', async () => {
    const fetchMock = renderApp('/admin/offers', {
      ...API, '/api/admin/offers': page(offer()), '/api/admin/promo-codes': page(promo()), 'PUT /api/admin/offers/1': {}, 'PATCH /api/admin/promo-codes/5/active': {},
    });
    expect(await screen.findByRole('heading', { level: 1, name: '1 offer is running' })).toBeInTheDocument();
    await click('Switched on: Family night', 'switch');
    expect(sent(fetchMock, 'PUT', '/api/admin/offers/1')[0]).toMatchObject({ title: 'Family night', discountText: '20% off', active: false });
    await click('Switched on: TEST10', 'switch');
    expect(sent(fetchMock, 'PATCH', '/api/admin/promo-codes/5/active')).toEqual([{ active: false }]);
  });

  it('adds an offer that runs for whole days in India', async () => {
    const fetchMock = renderApp('/admin/offers/new', { ...API, 'POST /api/admin/offers': reply(201, offer()), '/api/admin/offers': page(), '/api/admin/promo-codes': page() });
    await click('Add offer');
    expect(box('Title')).toHaveAccessibleDescription('Enter a title.');
    await type('Title', 'Family night');
    await choose('Shown large', 'A price');
    await type('Price in ₹', '199');
    await pickDay('First day', '2027-01-25');
    await pickDay('Last day', '2027-01-25');
    await pickDay('First day', '2027-01-26');
    await click('Add offer');
    expect(screen.getByLabelText('Last day')).toHaveAccessibleDescription('The last day cannot be before the first.');
    await pickDay('Last day', '2027-01-26');
    await click('Add offer');
    expect(await screen.findByText('“Family night” was added.')).toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/offers')).toEqual([{
      title: 'Family night', description: '', discountText: null, pricePaise: 19900, startsAt: '2027-01-26T00:00:00+05:30', endsAt: '2027-01-26T23:59:59+05:30', active: true,
    }]);
  });

  it('adds a promo code and shows what the server refuses at its field', async () => {
    let answer = reply(400, { message: 'Check.', fieldErrors: { code: 'This code already exists.' } });
    const fetchMock = renderApp('/admin/offers/codes/new', { ...API, 'POST /api/admin/promo-codes': () => answer, '/api/admin/offers': page(), '/api/admin/promo-codes': page() });
    await screen.findByRole('button', { name: 'Add promo code' });
    await type('Code', 'diwali50');
    await choose('Takes off', 'A fixed amount');
    await type('Amount in ₹', '50');
    await click('Add promo code');
    expect(box('Code')).toHaveAccessibleDescription(/already exists/);
    answer = reply(201, promo({ code: 'DIWALI50' }));
    await click('Add promo code');
    expect(await screen.findByText('The promo code DIWALI50 was added.')).toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/promo-codes')[1]).toEqual({
      code: 'DIWALI50', discountType: 'FLAT', percentOff: null, flatOffPaise: 5000, minOrderPaise: 0, usageLimit: null, expiresAt: null, active: true,
    });
  });
});

describe('reviews', () => {
  const summary = { averageRating: 4.25, total: 4, pending: 1 };

  it('shows a review on the homepage as the version that was read', async () => {
    const fetchMock = renderApp('/admin/reviews', {
      ...API, '/api/admin/reviews': page(review(), review({ id: 8, comment: null, rating: 2 })), '/api/admin/reviews/summary': summary,
      'PUT /api/admin/reviews/7/status': reply(409, { message: 'The customer has changed this review. Please read it again.' }), 'PUT /api/admin/reviews/8/status': {},
    });
    expect(await screen.findByRole('heading', { level: 1, name: '1 new review' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Show on homepage' })).toHaveLength(1); // not for stars without words
    await click('Show on homepage');
    expect(sent(fetchMock, 'PUT', '/api/admin/reviews/7/status')).toEqual([{ status: 'APPROVED', updatedAt: '2027-01-04T06:30:00.123456Z' }]);
    expect(await screen.findByRole('alert')).toHaveTextContent('has changed this review');
    await click('Mark as read');
    expect(sent(fetchMock, 'PUT', '/api/admin/reviews/8/status')[0]).toMatchObject({ status: 'HIDDEN' });
  });

  it('reorders quotes, and takes a customer’s one down through its review', async () => {
    const quote = (id, authorName, reviewId = null) => ({ id, reviewId, authorName, content: `Words of ${authorName}`, rating: 5, visible: true });
    const fetchMock = renderApp('/admin/reviews/quotes', {
      ...API, '/api/admin/testimonials': [quote(1, 'Asha', 7), quote(2, 'Ravi')], 'PUT /api/admin/testimonials/order': [], 'PUT /api/admin/reviews/7/status': {}, 'POST /api/admin/testimonials': {},
    });
    await click('Move quote by Ravi up');
    expect(sent(fetchMock, 'PUT', '/api/admin/testimonials/order')).toEqual([{ ids: [2, 1] }]);
    await click('More for quote by Asha');
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    await click('Take off the homepage');
    expect(sent(fetchMock, 'PUT', '/api/admin/reviews/7/status')).toEqual([{ status: 'HIDDEN' }]);
    await type('What they said', 'Best thali');
    await type('Who said it', 'Meera');
    await click('Add quote');
    expect(sent(fetchMock, 'POST', '/api/admin/testimonials')).toEqual([{ content: 'Best thali', authorName: 'Meera', rating: null, visible: true }]);
  });
});

describe('settings', () => {
  it('works out the delivery fees that customers pay', () => {
    expect(deliverySteps(1, 1000, 3.5)).toEqual([{ km: 1, fee: 0 }, { km: 2, fee: 1000 }, { km: 3, fee: 2000 }, { km: 3.5, fee: 3000 }]);
    expect(deliverySteps(0, 1000, 1)).toEqual([{ km: 1, fee: 1000 }]);
    expect(deliverySteps(1, 1000, 50)).toHaveLength(7);
    expect(deliverySteps(5, 1000, 1)).toEqual([]);
    expect(deliverySteps(NaN, 1000, 5)).toEqual([]);
  });

  it('saves delivery settings in paise, and nothing that makes no sense', async () => {
    const fetchMock = renderApp('/admin/settings/delivery', { ...API, 'PATCH /api/admin/settings': full });
    await screen.findByText('What a customer pays for delivery:');
    await retype('Each started km after that (₹)', '12.50');
    await retype('Farthest delivery (km)', 'far');
    await click('Save changes');
    expect(box('Farthest delivery (km)')).toHaveAccessibleDescription(/Enter a number/);
    expect(sent(fetchMock, 'PATCH', '/api/admin/settings')).toHaveLength(0);
    await retype('Farthest delivery (km)', '3');
    expect(screen.getByText('₹25')).toBeInTheDocument();
    expect(screen.getByText('Not saved yet')).toBeInTheDocument();
    await click('Save changes');
    expect(await screen.findByText(/^Saved/)).toBeInTheDocument();
    expect(sent(fetchMock, 'PATCH', '/api/admin/settings')[0]).toMatchObject({ deliveryFeePerKmPaise: 1250, maxDeliveryRadiusKm: 3, minOrderValuePaise: 19900 });
  });

  it('splits the location, and asks before unsaved changes are lost', async () => {
    const fetchMock = renderApp('/admin/settings/restaurant', { ...API, 'PATCH /api/admin/settings': full });
    await screen.findByRole('button', { name: 'Save changes' });
    await retype('Location on the map', '18.52043');
    await click('Save changes');
    expect(box('Location on the map')).toHaveAccessibleDescription(/two numbers/);
    await type('Location on the map', ', 73.856712345');
    await click('Opening hours', 'link');
    await click('Keep editing');
    expect(box('Location on the map')).toBeInTheDocument();
    await click('Save changes');
    await screen.findByText(/^Saved/);
    expect(sent(fetchMock, 'PATCH', '/api/admin/settings')[0]).toMatchObject({ restaurantLatitude: 18.52043, restaurantLongitude: 73.856712 });
    await click('Opening hours', 'link');
    expect(await screen.findByRole('switch', { name: 'Monday' })).not.toBeChecked();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edits opening hours, breaks and closed days', async () => {
    const fetchMock = renderApp('/admin/settings/hours', { ...API, 'PATCH /api/admin/settings': full });
    await click('Monday', 'switch');
    await click('Add a break on Monday');
    await pickTime('Monday, opens again', '14:00');
    expect(screen.getByText('These times overlap.')).toBeInTheDocument();
    await click('Save changes');
    expect(screen.getByRole('alert')).toHaveTextContent('Check the times of Monday.');
    await pickTime('Monday, opens again', '18:00');
    await pickTime('Monday, closes', '01:00');
    await click('Use Monday’s hours for every day');
    await pickDay('Day', '2098-10-20');
    await type('Reason (optional)', 'Diwali');
    await click('Save changes'); // the day was typed but not added
    await screen.findByText(/^Saved/);
    const [body] = sent(fetchMock, 'PATCH', '/api/admin/settings');
    expect(body.openingHours.SUNDAY).toEqual([{ open: '11:00', close: '15:00' }, { open: '18:00', close: '01:00' }]);
    expect(body.closedDays).toEqual([{ date: '2098-10-20', reason: 'Diwali' }, { date: '2999-01-26', reason: 'Republic Day' }]);
  });

  it('edits a policy page with a preview', async () => {
    const policy = { slug: 'terms', title: 'Terms', content: 'Old', needsReview: true };
    const fetchMock = renderApp('/admin/settings/policies', { ...API, '/api/policies': [policy], '/api/policies/terms': policy, 'PUT /api/admin/policies/terms': policy });
    await click('Terms', 'link');
    await screen.findByRole('textbox', { name: 'Text' });
    await retype('Text', '## Orders');
    expect(within(screen.getByRole('region', { name: 'Preview' })).getByRole('heading', { name: 'Orders' })).toBeInTheDocument();
    await click('This page still needs checking', 'checkbox');
    await click('Save changes');
    expect(sent(fetchMock, 'PUT', '/api/admin/policies/terms')).toEqual([{ title: 'Terms', content: '## Orders', needsReview: false }]);
  });
});
