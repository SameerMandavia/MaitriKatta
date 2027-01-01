import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe as group, expect, it, vi } from 'vitest';
import { changes, describe, GROUPS } from '../admin/activity.js';
import { page, renderApp, reply } from './renderApp.jsx';

const me = { id: 1, role: 'ADMIN', name: 'Owner', email: 'owner@example.com', enabled: true, createdAt: '2026-12-01T06:30:00Z' };
const other = { id: 2, role: 'KITCHEN', name: 'Ravi', email: 'ravi@example.com', enabled: true, createdAt: '2026-12-31T06:30:00Z' };
const API = { '/api/auth/me': { ...me, }, '/api/admin/staff': [other, me] };
const entry = (action, more) => ({ id: 1, actorId: 1, actorName: 'Owner', action, entityType: 'X', entityId: '5', oldValue: null, newValue: null, createdAt: '2027-01-04T06:30:00Z', ...more });
const sentence = (value) => { const { before, name, after } = describe(value); return `${before} ${name} ${after}`.trim(); };
const sent = (fetchMock, method) => fetchMock.mock.calls.filter(([, options]) => options.method === method)
  .map(([url, { body }]) => [new URL(url).pathname, JSON.parse(body)]);
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

group('staff accounts', () => {
  it('adds one and shows a wrong own password at its field', async () => {
    let answer = reply(400, { message: 'Check.', fieldErrors: { yourPassword: 'This password is not correct.' } });
    const fetchMock = renderApp('/admin/settings/staff', { ...API, '/api/admin/staff': [me], 'POST /api/admin/staff': () => answer });
    expect(await screen.findByRole('heading', { level: 1, name: 'Only you can log in' })).toBeInTheDocument();
    await click('Add a staff account');
    await userEvent.type(screen.getByLabelText('Name'), 'Ravi');
    await userEvent.type(screen.getByLabelText('Email'), 'ravi@example.com');
    await userEvent.type(screen.getByLabelText('First password'), 'short');
    await userEvent.type(screen.getByLabelText('Your own password'), 'my-own-password');
    await click('Add account');
    expect(screen.getByLabelText('First password')).toHaveAccessibleDescription(/Use at least 12/);
    expect(screen.getByRole('group', { name: 'What does this person do?' })).toHaveAccessibleDescription('Choose what this person does.');
    expect(screen.getByRole('radio', { name: /^Owner/ })).toHaveFocus();
    expect(sent(fetchMock, 'POST')).toHaveLength(0);
    await userEvent.click(screen.getByRole('radio', { name: /^Kitchen/ }));
    await userEvent.type(screen.getByLabelText('First password'), '-but-longer');
    await click('Add account');
    expect(screen.getByLabelText('Your own password')).toHaveAccessibleDescription('This password is not correct.');
    answer = reply(201, other);
    await click('Add account');
    expect(await screen.findByText(/^Ravi can now log in with ravi@example.com/)).toBeInTheDocument();
    expect(sent(fetchMock, 'POST')[1]).toEqual(['/api/admin/staff', { name: 'Ravi', email: 'ravi@example.com', role: 'KITCHEN', password: 'short-but-longer', yourPassword: 'my-own-password' }]);
  });

  it('switches off others after a question, but not yourself', async () => {
    const fetchMock = renderApp('/admin/settings/staff', { ...API, 'PUT /api/admin/staff/2/enabled': { ...other, enabled: false } });
    const tiles = within(await screen.findByRole('list', { name: 'Staff' })).getAllByRole('listitem');
    expect(tiles[0]).toHaveTextContent('This is you');
    expect(within(tiles[0]).queryByRole('button', { name: /Switch off/ })).not.toBeInTheDocument();
    await click('More for Ravi');
    await click('Switch off');
    expect(sent(fetchMock, 'PUT')).toHaveLength(0);
    await click('Yes, switch off');
    expect(await screen.findByText(/Ravi is logged out/)).toBeInTheDocument();
    expect(sent(fetchMock, 'PUT')).toEqual([['/api/admin/staff/2/enabled', { enabled: false }]]);
  });

  it('changes your own password only when it was typed the same twice', async () => {
    const fetchMock = renderApp('/admin/settings/staff', { ...API, 'PUT /api/admin/staff/1/password': reply(204, null) });
    await click('Change my password');
    await userEvent.type(screen.getByLabelText('Your password now'), 'my-own-password');
    await userEvent.type(screen.getByLabelText('New password'), 'a-better-password');
    await userEvent.type(screen.getByLabelText('New password again'), 'a-bettr-password');
    await click('Save password');
    expect(screen.getByLabelText('New password again')).toHaveAccessibleDescription('This is not the same password.');
    await userEvent.clear(screen.getByLabelText('New password again'));
    await userEvent.type(screen.getByLabelText('New password again'), 'a-better-password');
    await click('Save password');
    expect(await screen.findByText(/^Your password was changed/)).toBeInTheDocument();
    expect(sent(fetchMock, 'PUT')).toEqual([['/api/admin/staff/1/password', { password: 'a-better-password', yourPassword: 'my-own-password' }]]);
  });
});

group('activity log', () => {
  it('tells about roles and a closed website', () => {
    expect(sentence(entry('ADMIN_CREATED', { newValue: 'Ravi: KITCHEN' }))).toBe('added the staff account of Ravi as Kitchen');
    expect(sentence(entry('ADMIN_CREATED', { newValue: 'Ravi' }))).toBe('added the staff account of Ravi'); // from before there were roles
    expect(sentence(entry('ADMIN_ROLE_CHANGED', { oldValue: 'Ravi: KITCHEN', newValue: 'Ravi: MANAGER' }))).toBe('changed the role of Ravi to Manager');
    expect(sentence(entry('SETTING_UPDATED', { entityId: 'websiteClosed', oldValue: 'false', newValue: 'true' }))).toBe('closed the website');
  });

  it('says what happened in words', () => {
    expect(sentence(entry('ORDER_STATUS_CHANGED', { entityId: 'MK-1', oldValue: 'PLACED', newValue: 'PREPARING' }))).toBe('moved order MK-1 to “Preparing”');
    expect(sentence(entry('DISH_PRICE_CHANGED', { oldValue: 'Tikka: Half: ₹100.00', newValue: 'Tikka: Half: ₹120.00' }))).toBe('changed the price of Tikka: Half');
    expect(sentence(entry('STOCK_CHANGED', { oldValue: 'Misal: 4', newValue: 'Misal: 2 (ADJUSTMENT, spoiled: two)' }))).toBe('changed the stock of Misal');
    expect(sentence(entry('PROMO_CODE_UPDATED', { newValue: 'TEN: 10% off, active' }))).toBe('changed the promo code TEN');
    expect(sentence(entry('ADMIN_PASSWORD_CHANGED', { entityId: '1', newValue: 'Owner' }))).toBe('changed their own password');
    expect(sentence(entry('ADMIN_PASSWORD_CHANGED', { newValue: 'Ravi' }))).toBe('set a new password for Ravi');
    expect(sentence(entry('SOMETHING_NEW'))).toBe('something new 5');
    for (const action of Object.values(GROUPS).flatMap(({ actions }) => actions)) expect(sentence(entry(action))).not.toMatch(/_|undefined/);
  });

  it('shows only what differs, without raw values', () => {
    expect(changes(entry('DISH_UPDATED', { oldValue: 'Name: A\nPopular: false\nImage: none', newValue: 'Name: A\nPopular: true\nImage: /uploads/x.jpg' })))
      .toEqual({ was: ['Popular: no', 'Image: none'], now: ['Popular: yes', 'Image: a photo'] });
    expect(changes(entry('SETTING_UPDATED', { entityId: 'deliveryFeePerKmPaise', oldValue: '1500', newValue: '1000' }))).toEqual({ was: ['₹15'], now: ['₹10'] });
    const hours = (monday) => JSON.stringify({ MONDAY: monday, TUESDAY: [] });
    expect(changes(entry('SETTING_UPDATED', { entityId: 'openingHours', oldValue: hours([]), newValue: hours([{ open: '11:00', close: '23:00' }]) })))
      .toEqual({ was: ['Monday: Closed'], now: ['Monday: 11:00 am to 11:00 pm'] });
    expect(changes(entry('SETTING_UPDATED', { entityId: 'closedDays', oldValue: 'broken', newValue: '[]' }))).toEqual({ was: ['broken'], now: ['None'] });
    expect(changes(entry('STOCK_CHANGED', { oldValue: 'Misal: 4', newValue: 'Misal: 2 (ADJUSTMENT, spoiled)' })).now).toEqual(['Misal: 2 (corrected, spoiled)']);
  });

  it('asks the server for one person and one group', async () => {
    const fetchMock = renderApp('/admin/settings/activity?who=2', { ...API, '/api/admin/audit-logs': page(entry('CUSTOMER_PHONE_REVEALED', { entityId: '9' })) });
    expect(await screen.findByRole('link', { name: 'customer 9' })).toHaveAttribute('href', '/admin/customers/9');
    expect(screen.getByRole('combobox', { name: 'Who' })).not.toHaveTextContent('Anybody');
    await click('Settings');
    await vi.waitFor(() => {
      const { searchParams } = new URL(fetchMock.mock.calls.findLast(([url]) => url.includes('audit-logs'))[0]);
      expect(searchParams.getAll('action')).toEqual(GROUPS.settings.actions);
      expect(searchParams.get('actorId')).toBe('2');
    });
  });
});
