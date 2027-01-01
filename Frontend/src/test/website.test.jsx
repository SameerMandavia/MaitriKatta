import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { changes, describe as sentence } from '../admin/activity.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const IDS = ['facts', 'categories', 'popular', 'offers', 'story', 'testimonials', 'visit'];
const parts = (ids, hidden = []) => ids.map((id) => ({ id, shown: !hidden.includes(id) }));
const title = (name) => screen.queryByRole('heading', { level: 2, name });

describe('the homepage that staff arranged', () => {
  it('follows their order, words and what they hid', async () => {
    renderApp('/', { '/api/settings': { ...settings, tagline: 'Ghar ka khana', popularTitle: 'Loved by all', marathiName: '', homeSections: parts(['facts', 'story', 'popular', 'categories', 'offers', 'testimonials', 'visit'], ['visit', 'facts']) } });
    expect(await screen.findByRole('heading', { level: 1, name: 'Ghar ka khana' })).toBeInTheDocument();
    const story = await screen.findByRole('heading', { name: 'What is a katta?' });
    expect(story.compareDocumentPosition(title('Loved by all')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(title('Visit us')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Good to know' })).not.toBeInTheDocument();
    for (const name of ['Opening hours', 'Visit us', 'Send a message']) expect(screen.queryByRole('link', { name })).not.toBeInTheDocument();
    expect(screen.queryByText('मैत्री कट्टा')).not.toBeInTheDocument();
    expect(screen.getByText('कट्टा')).toHaveAttribute('lang', 'mr');
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument();
  });

  it('offers a chat when there is a number', async () => {
    renderApp('/', { '/api/settings': { ...settings, whatsappNumber: '+919876543210' } });
    expect(await screen.findByRole('link', { name: 'Chat with us on WhatsApp' })).toHaveAttribute('href', 'https://wa.me/919876543210');
  });

  it('still works when the settings cannot be loaded', async () => {
    renderApp('/', { '/api/settings': reply(500, { message: 'Something broke.' }) });
    expect(await screen.findByRole('heading', { level: 1, name: 'Hot Indian food, delivered to your door' })).toBeInTheDocument();
    expect(title('Popular right now')).toBeInTheDocument();
  });
});

describe('the website page', () => {
  const words = Object.fromEntries(['categories', 'popular', 'offers', 'testimonials', 'visit'].map((id) => [`${id}Title`, `The ${id}`]));
  const full = { ...settings, ...words, homeSections: parts(IDS), marathiName: 'मैत्री कट्टा', tagline: 'Hot food', logoImageUrl: null, shareImageUrl: null, shareTitle: 'Indian food', shareText: 'Order online', whatsappNumber: null,
    trackingPlaced: 'Got it', trackingPreparing: 'Cooking', trackingOutForDelivery: 'Coming', trackingDelivered: 'Enjoy', trackingThanks: 'Thanks' };
  const dish = (id, name) => ({ id, name, pricePaise: 10000, veg: true, inStock: id !== 3, active: true, imageUrl: null, category: { slug: 'a', name: 'A' } });
  const click = async (name, role = 'button') => userEvent.click(await screen.findByRole(role, { name }));
  const calls = (fetchMock, method, path) => fetchMock.mock.calls.filter(([url, options]) => options.method === method && new URL(url).pathname === path).map(([, { body }]) => body);
  const open = (more) => renderApp('/admin/settings/website', {
    '/api/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'ADMIN' }, '/api/settings': full, 'PATCH /api/admin/settings': full,
    '/api/admin/dishes': page(dish(1, 'Naan'), dish(2, 'Lassi')), '/api/dishes': page(dish(1, 'Naan'), dish(2, 'Lassi'), dish(3, 'Kulfi')), ...more,
  });
  beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

  it('moves and hides parts of the homepage and changes words', async () => {
    const fetchMock = open();
    await click('Move Our story up');
    await click('Offers', 'switch');
    expect(screen.getByRole('button', { name: 'Move Categories up' })).toBeDisabled();
    const heading = screen.getByRole('textbox', { name: 'Heading of Top dishes' });
    await userEvent.clear(heading);
    await userEvent.type(heading, 'Loved by all');
    await click('Save changes');
    expect(await screen.findByText(/^Saved/)).toBeInTheDocument();
    const body = JSON.parse(calls(fetchMock, 'PATCH', '/api/admin/settings')[0]);
    expect(body.homeSections).toEqual(parts(['facts', 'categories', 'popular', 'story', 'offers', 'testimonials', 'visit'], ['offers']));
    expect(body).toMatchObject({ popularTitle: 'Loved by all', whatsappNumber: '' });
    expect(body).not.toHaveProperty('storyImageUrl');
  });

  it('saves a photo at once, and goes back to the standard one', async () => {
    const path = '/api/admin/settings/storyImageUrl/image';
    const fetchMock = open({ [`POST ${path}`]: { ...full, storyImageUrl: 'http://x/new.webp' }, [`DELETE ${path}`]: full });
    const photo = within(await screen.findByRole('group', { name: 'Photo' }));
    await userEvent.upload(photo.getByLabelText('Change photo'), new File(['x'], 'a.png', { type: 'image/png' }));
    await waitFor(() => expect(photo.getByRole('img')).toHaveAttribute('src', 'http://x/new.webp'));
    expect(calls(fetchMock, 'POST', path)[0]).toBeInstanceOf(FormData);
    await userEvent.click(photo.getByRole('button', { name: 'Use the standard one' }));
    await waitFor(() => expect(photo.getByRole('img')).toHaveAttribute('src', '/images/story-chai.jpg'));
  });

  it('orders the top dishes, also those that are sold out', async () => {
    const fetchMock = open({ 'PUT /api/admin/dishes/popular': reply(204, null) });
    const ids = () => calls(fetchMock, 'PUT', '/api/admin/dishes/popular').map((body) => JSON.parse(body).ids);
    await click('Move Lassi up');
    await waitFor(() => expect(ids()).toEqual([[2, 1]]));
    await waitFor(() => expect(screen.getByRole('list', { name: 'Top dishes' })).toHaveAttribute('aria-busy', 'false'));
    await click(/^Kulfi/);
    await waitFor(() => expect(ids()[1]).toEqual([1, 2, 3]));
    await waitFor(() => expect(screen.getByRole('list', { name: 'Top dishes' })).toHaveAttribute('aria-busy', 'false'));
    await click('Take Naan off the top dishes');
    await waitFor(() => expect(ids()[2]).toEqual([2]));
  });
});

it('reads well in the activity log', () => {
  const entry = (entityId, oldValue, newValue) => changes({ action: 'SETTING_UPDATED', entityId, oldValue, newValue });
  expect(entry('storyImageUrl', '', '/uploads/a.webp')).toEqual({ was: ['The standard picture'], now: ['Your own picture'] });
  expect(entry('homeSections', JSON.stringify(parts(['facts', 'offers'])), JSON.stringify(parts(['facts', 'offers'], ['offers'])))).toEqual({ was: ['2. Offers'], now: ['2. Offers (hidden)'] });
  expect(sentence({ action: 'TOP_DISHES_CHANGED', entityId: 'top' })).toMatchObject({ before: 'changed the', name: 'top dishes' });
});
