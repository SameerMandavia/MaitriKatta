import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { mayOpen, mayReach } from '../lib/roles.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const as = (role) => ({ id: 3, name: 'Asha', email: 'asha@example.com', role });
const order = (orderNumber, status) => ({
  orderNumber, status, customerName: 'Ravi', customerPhone: '+919800000002', deliveryAddress: '4 Test Road', distanceKm: 1, items: [{ dishId: 1, name: 'Misal', quantity: 1, unitPricePaise: 20000, lineTotalPaise: 20000 }],
  totalPaise: 20000, subtotalPaise: 20000, discountPaise: 0, deliveryFeePaise: 0, gstPaise: 0, placedAt: '2027-01-01T06:30:00Z', scheduledFor: null, codPaymentStatus: 'PENDING', notes: null, cashCollectedAt: null,
});
const asked = (fetchMock) => fetchMock.mock.calls.map(([url]) => new URL(url).pathname);
const entry = { id: 7, actorId: 3, actorName: 'Asha', action: 'SETTING_UPDATED', entityType: 'SiteSetting', entityId: 'tagline', oldValue: 'Old words', newValue: 'New words', createdAt: '2027-01-01T06:30:00Z' };

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

describe('roles', () => {
  it('opens only the pages for each one', () => {
    const open = (role) => ['/admin/overview', '/admin/orders', '/admin/orders/all', '/admin/orders/new', '/admin/orders/MK-1', '/admin/orders/MK-1/ticket', '/admin/menu', '/admin/menu/4', '/admin/customers', '/admin/settings/hours', '/admin/settings/staff', '/admin/settings/activity', '/admin/settings/backups']
      .filter((path) => mayOpen({ role }, path)).map((path) => path.slice(7));
    expect(open('ADMIN')).toHaveLength(13);
    expect(open('MANAGER')).toHaveLength(11);
    expect(open('KITCHEN')).toEqual(['orders', 'orders/MK-1', 'orders/MK-1/ticket', 'menu', 'settings/staff']);
    expect(open('DELIVERY')).toEqual(['orders', 'orders/MK-1', 'settings/staff']);
    expect(mayReach({ role: 'KITCHEN' }, 'DELIVERED')).toBe(false);
    expect(mayReach({ role: 'DELIVERY' }, 'DELIVERED')).toBe(true);
  });

  it('shows a rider the orders on the road with address and phone, and nothing else', async () => {
    const fetchMock = renderApp('/admin', { '/api/auth/me': as('DELIVERY'), '/api/admin/orders': page(order('MK-1', 'OUT_FOR_DELIVERY')) });
    expect(await screen.findByText('4 Test Road')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /98000 00002/ })).toHaveAttribute('href', 'tel:+919800000002');
    expect(screen.getByRole('link', { name: 'Map' })).toHaveAttribute('href', expect.stringContaining('4%20Test%20Road'));
    expect(screen.queryByRole('link', { name: /Overview|Menu|Customers|Settings/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'My login' }).length).toBeGreaterThan(0);
    expect(asked(fetchMock)).not.toContain('/api/admin/overview');
  });

  it('gives the kitchen no button for delivering and no dish pages', async () => {
    renderApp('/admin/orders', { '/api/auth/me': as('KITCHEN'), '/api/admin/orders': page(order('MK-1', 'PLACED'), order('MK-2', 'OUT_FOR_DELIVERY')) });
    const first = (await screen.findByRole('link', { name: /MK-1/ })).closest('li');
    expect(within(first).getByRole('button', { name: /cooking|Preparing/i })).toBeInTheDocument();
    expect(within(screen.getByRole('link', { name: /MK-2/ }).closest('li')).queryByRole('button', { name: /deliver/i })).not.toBeInTheDocument();
  });

  it('leads away from pages for others', async () => {
    renderApp('/admin/settings/hours', { '/api/auth/me': as('KITCHEN'), '/api/admin/orders': page() });
    expect(await screen.findByRole('button', { name: /sound for new orders/ })).toBeInTheDocument();
  });
});

describe('a closed website', () => {
  const closed = { ...settings, websiteClosed: true, websiteClosedText: 'The power is out. Back at 7 pm.', whatsappNumber: '+919800000003' };
  const API = { '/api/settings': closed, '/api/restaurant/status': { open: false, websiteClosed: true, nextOpening: null, scheduledOrdersEnabled: false } };

  it('tells customers in the words of the staff, and keeps the policies', async () => {
    localStorage.clear();
    renderApp('/menu', API);
    expect(await screen.findByRole('heading', { name: 'We will be back soon' })).toBeInTheDocument();
    expect(screen.getByText('The power is out. Back at 7 pm.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Call us/ })).toHaveAttribute('href', 'tel:+919800000001');
  });

  it('still shows staff the website', async () => {
    renderApp('/', { ...API, '/api/auth/me': as('MANAGER') });
    expect(await screen.findByRole('link', { name: 'Open it again' })).toHaveAttribute('href', '/admin/settings/closed');
    expect(screen.queryByRole('heading', { name: 'We will be back soon' })).not.toBeInTheDocument();
  });

  it('is closed only after a question', async () => {
    let sent;
    const now = () => ({ ...closed, websiteClosed: Boolean(sent) });
    renderApp('/admin/settings/closed', { '/api/auth/me': as('ADMIN'), '/api/settings': now, '/api/restaurant/status': now, 'PATCH /api/admin/settings': (body) => { sent = body; return closed; } });
    await userEvent.click(await screen.findByRole('button', { name: 'Close the website…' }));
    expect(sent).toBeUndefined();
    await userEvent.click(await screen.findByRole('button', { name: 'Close the website' }));
    await waitFor(() => expect(sent).toEqual({ websiteClosed: true }));
    expect(await screen.findByRole('heading', { name: 'The website is closed' })).toBeInTheDocument();
  });
});

describe('safety pages', () => {
  it('warns when the daily backup is missing', async () => {
    renderApp('/admin/settings/backups', { '/api/auth/me': as('ADMIN'), '/api/admin/backups': [{ day: '2026-01-01', finishedAt: '2026-01-01T00:05:00Z', sizeBytes: 2_400_000 }] });
    expect(await screen.findByRole('heading', { level: 1, name: 'The daily backup is missing' })).toBeInTheDocument();
    expect(screen.getByText('2.4 MB')).toBeInTheDocument();
  });

  it('brings back an old setting after a question', async () => {
    let times = 0;
    renderApp('/admin/settings/activity', { '/api/auth/me': as('ADMIN'), '/api/admin/staff': [as('ADMIN')], '/api/admin/audit-logs': page(entry), 'POST /api/admin/settings/history/7/restore': () => { times += 1; return reply(200, settings); } });
    await userEvent.click(await screen.findByRole('button', { name: /^Bring this back: Line above the turntable/ }));
    expect(times).toBe(0);
    await userEvent.click(await screen.findByRole('button', { name: 'Bring it back' }));
    await waitFor(() => expect(times).toBe(1));
  });
});
