import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { pageNumbers, paginate } from '../lib/paginate.js';
import { page, renderApp, reply } from './renderApp.jsx';

const API = { '/api/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'ADMIN' } };
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));
const lastQuery = (fetchMock, path) => new URL(fetchMock.mock.calls.findLast(([url]) => new URL(url).pathname === path)[0]).searchParams;

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

describe('pages of a list', () => {
  it('cuts a list and never goes past its end', () => {
    expect(paginate([1, 2, 3, 4, 5], 1, 2)).toEqual({ items: [3, 4], page: 1, size: 2, totalItems: 5, totalPages: 3 });
    expect(paginate([1, 2, 3], 9, 2)).toMatchObject({ items: [3], page: 1 });
    expect(paginate([], 3, 2)).toMatchObject({ items: [], page: 0, totalPages: 0 });
  });

  it('leaves out numbers far from this page', () => {
    expect(pageNumbers(0, 3)).toEqual([0, 1, 2]);
    expect(pageNumbers(5, 12)).toEqual([0, null, 4, 5, 6, null, 11]);
    expect(pageNumbers(0, 12)).toEqual([0, 1, null, 11]);
  });

  it('shows 20 dishes at a time, and starts over when a search changes', async () => {
    const category = { id: 1, name: 'Starters', slug: 'starters', displayOrder: 1, active: true };
    const empty = { id: 2, name: 'Desserts', slug: 'desserts', displayOrder: 2, active: true };
    const dishes = Array.from({ length: 23 }, (_, i) => ({
      id: i + 1, name: `Dish ${i + 1}`, description: '', pricePaise: 10000, veg: true, imageUrl: null, popular: false, active: true, stockQuantity: 20, lowStockThreshold: 5, lowStock: false, category,
    }));
    renderApp('/admin/menu', { ...API, '/api/admin/categories': page(category, empty), '/api/admin/dishes': page(...dishes) });
    expect(await screen.findByText('1 to 20 of 23 dishes')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Dish 21' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Desserts' })).not.toBeInTheDocument();
    await click('Next page');
    expect(screen.getByText('21 to 23 of 23 dishes')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dish 21' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Desserts' })).toBeInTheDocument(); // empty, after the last dish
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await userEvent.type(screen.getByRole('searchbox'), 'Dish');
    expect(await screen.findByText('1 to 20 of 23 dishes')).toBeInTheDocument();
  });

  it('goes back a page when the last message on it is deleted', async () => {
    let messages = Array.from({ length: 13 }, (_, i) => ({ id: i + 1, name: `Guest ${i + 1}`, phone: '+919800000009', message: 'Hello', createdAt: '2027-01-04T06:30:00Z', handledAt: null, handledBy: null }));
    let shown = 0;
    const fetchMock = renderApp('/admin/messages', {
      ...API,
      '/api/admin/contact-messages': () => ({ items: messages.slice(shown * 12, shown * 12 + 12), page: shown, size: 12, totalItems: messages.length, totalPages: Math.ceil(messages.length / 12) }),
      'DELETE /api/admin/contact-messages/13': () => { messages = messages.slice(0, 12); return reply(204, null); },
    });
    await screen.findByText('1 to 12 of 13 messages');
    shown = 1;
    await click('Page 2');
    expect(await screen.findByRole('heading', { name: 'Guest 13' })).toBeInTheDocument();
    expect(lastQuery(fetchMock, '/api/admin/contact-messages').get('page')).toBe('1');
    await click('More for Guest 13');
    await click('Delete');
    await click('Yes, delete it');
    shown = 0;
    expect(await screen.findByRole('heading', { name: 'Guest 1' })).toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Pages of messages' })).getByRole('status')).toHaveTextContent('12 messages');
  });
});
