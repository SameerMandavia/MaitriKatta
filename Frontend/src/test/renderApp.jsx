import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import { SiteProvider } from '../context/SiteContext.jsx';
import { routes } from '../routes.jsx';

const slots = [{ open: '11:00', close: '15:00' }, { open: '18:00', close: '23:00' }];

export const settings = {
  restaurantName: 'Maitri Katta',
  announcementText: 'Free delivery today',
  restaurantAddress: '12 Sample Street',
  restaurantLatitude: 18.52,
  restaurantLongitude: 73.85,
  restaurantPhone: '+919800000001',
  fssaiNumber: '12345678901234',
  instagramUrl: null,
  facebookUrl: null,
  openingHours: {
    MONDAY: [], TUESDAY: slots, WEDNESDAY: slots, THURSDAY: slots, FRIDAY: slots, SATURDAY: slots, SUNDAY: slots,
  },
  closedDays: [{ date: '2020-01-26', reason: 'Past holiday' }, { date: '2999-01-26', reason: 'Republic Day' }],
  freeDeliveryRadiusKm: 1,
  estimatedDeliveryMinutes: 35,
  maxQuantityPerItem: 2,
  minOrderValuePaise: 19900,
  maxDeliveryRadiusKm: 5,
  cancellationFeePercent: 30,
  storyTitle: 'What is a katta?',
  storyText: 'In Marathi, a कट्टा (katta) is a low wall.\n\nमैत्री means friendship.',
  storyImageUrl: null,
  storyImageText: 'Two cups of chai',
  scheduledOrdersEnabled: false,
};

const page = (...items) => ({ items, page: 0, size: 20, totalItems: items.length, totalPages: 1 });

const DEFAULTS = {
  '/api/settings': settings,
  '/api/restaurant/status': { open: true, nextOpening: null, scheduledOrdersEnabled: false },
  '/api/offers': page(),
  '/api/testimonials': page(),
  '/api/dishes': page({ id: 1, name: 'Paneer Tikka', pricePaise: 24950, veg: true, inStock: false, imageUrl: '/x.jpg', category: { slug: 'starters', name: 'Starters' } }),
};

export const reply = (status, body) => ({ status, body });
export { page };

/**
 * Renders the whole site at `path` against a fake API. `responses` maps "/api/path" (or "POST /api/path")
 * to a JSON body, a `reply(status, body)`, or a function that gets the JSON sent and returns either. Returns the fetch mock.
 */
export function renderApp(path, responses = {}) {
  const all = { ...DEFAULTS, ...responses };
  const fetchMock = vi.fn(async (url, { method, body: sent }) => {
    const { pathname } = new URL(url);
    let answer = all[method === 'GET' ? pathname : `${method} ${pathname}`];
    if (typeof answer === 'function') answer = answer(typeof sent === 'string' ? JSON.parse(sent) : sent);
    if (answer === undefined) answer = reply(404, { code: 'NOT_FOUND', message: 'Not found.' });
    const { status, body } = typeof answer.status === 'number' ? answer : reply(200, answer);
    return { ok: status < 400, status, json: async () => body };
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <SiteProvider>
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
        </CartProvider>
      </AuthProvider>
    </SiteProvider>,
  );
  return fetchMock;
}
