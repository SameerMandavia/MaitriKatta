import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { choose } from './controls.js';
import { page, renderApp, reply } from './renderApp.jsx';

const starters = { id: 1, name: 'Starters', slug: 'starters', displayOrder: 1, active: true };
const breads = { id: 2, name: 'Breads', slug: 'breads', displayOrder: 2, active: true };
const dish = (id, name, stockQuantity, more) => ({
  id, name, description: '', pricePaise: 24950, veg: true, imageUrl: null, popular: false, active: true, stockQuantity, lowStockThreshold: 5,
  lowStock: stockQuantity <= 5, category: starters, ...more,
});
const API = {
  '/api/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'ADMIN' },
  '/api/admin/categories': page(starters, breads),
  '/api/admin/stock-movements': page({ id: 9, dishId: 1, dishName: 'Paneer Tikka', quantityChange: -2, quantityAfter: 18, reason: 'ORDER_PLACED', changedBy: null, note: null, createdAt: '2027-01-04T06:30:00Z' }),
};
const sent = (fetchMock, method, path) => fetchMock.mock.calls
  .filter(([url, options]) => options.method === method && new URL(url).pathname === path)
  .map(([, { body }]) => (typeof body === 'string' ? JSON.parse(body) : body));
const click = async (name, role = 'button') => userEvent.click(await screen.findByRole(role, { name }));
const type = (name, text) => userEvent.type(screen.getByRole('textbox', { name }), text);

beforeEach(() => {
  localStorage.setItem('mk_logged_in', '1');
  URL.createObjectURL = vi.fn(() => 'blob:photo');
  URL.revokeObjectURL = vi.fn();
});

describe('menu board', () => {
  it('leads with what is sold out, filters by stock, and adds stock', async () => {
    let naan = dish(2, 'Garlic Naan', 0, { category: breads });
    const fetchMock = renderApp('/admin/menu', {
      ...API,
      '/api/admin/dishes': () => page(dish(1, 'Paneer Tikka', 20), naan, dish(3, 'Old dish', 0, { active: false })),
      'POST /api/admin/dishes/2/stock': ({ change }) => { naan = dish(2, 'Garlic Naan', change, { category: breads }); return naan; },
    });
    expect(await screen.findByRole('heading', { level: 1, name: '1 dish is sold out' })).toBeInTheDocument();
    await click('Sold out 1');
    expect(screen.queryByRole('link', { name: 'Paneer Tikka' })).not.toBeInTheDocument();
    await click('All 3');
    await click('Add stock: Garlic Naan');
    await click('Add');
    expect(screen.getByRole('textbox', { name: 'Portions that arrived' })).toHaveAccessibleDescription('Enter how many portions.');
    await click('20');
    await click('Add');
    expect(await screen.findByRole('heading', { level: 1, name: 'Everything is in stock' })).toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/dishes/2/stock')).toEqual([{ type: 'RESTOCK', change: 20 }]);
  });

  it('takes a dish off the menu', async () => {
    const fetchMock = renderApp('/admin/menu', { ...API, '/api/admin/dishes': page(dish(1, 'Paneer Tikka', 20)), 'PATCH /api/admin/dishes/1/active': {} });
    await click('On the menu: Paneer Tikka', 'switch');
    expect(sent(fetchMock, 'PATCH', '/api/admin/dishes/1/active')).toEqual([{ active: false }]);
  });
});

describe('one dish', () => {
  const fillNew = async () => {
    await type('Name', 'Misal Pav');
    await choose('Category', 'Breads');
    await type('Price in ₹', '89.50');
    await choose('Veg or non-veg', 'Veg');
    await type('Portions in stock', '30');
  };

  it('checks the form, then adds the dish with its photo', async () => {
    const fetchMock = renderApp('/admin/menu/new', {
      ...API, '/api/admin/dishes': page(), 'POST /api/admin/dishes': reply(201, dish(7, 'Misal Pav', 30)), 'POST /api/admin/dishes/7/image': dish(7, 'Misal Pav', 30),
    });
    await click('Add dish');
    expect(screen.getByRole('textbox', { name: 'Price in ₹' })).toHaveAccessibleDescription(/such as 249/);
    expect(sent(fetchMock, 'POST', '/api/admin/dishes')).toHaveLength(0);
    await fillNew();
    expect(screen.getByText('₹89.50')).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText('Add a photo'), new File(['x'], 'misal.jpg', { type: 'image/jpeg' }));
    expect(await screen.findByText('Not saved yet')).toBeInTheDocument();
    await click('Add dish');
    expect(await screen.findByText('Misal Pav was added.')).toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/dishes')).toEqual([{
      name: 'Misal Pav', categoryId: 2, pricePaise: 8950, veg: true, description: '', lowStockThreshold: 5, popular: false, active: true, initialStock: 30,
    }]);
    expect(sent(fetchMock, 'POST', '/api/admin/dishes/7/image')[0].get('file')).toBeInstanceOf(Blob);
  });

  it('does not add the dish twice when only the photo failed', async () => {
    const fetchMock = renderApp('/admin/menu/new', {
      ...API, 'POST /api/admin/dishes': reply(201, dish(7, 'Misal Pav', 30)), '/api/admin/dishes/7': dish(7, 'Misal Pav', 30), 'PUT /api/admin/dishes/7': dish(7, 'Misal Pav', 30),
      'POST /api/admin/dishes/7/image': reply(400, { message: 'Check.', fieldErrors: { file: 'Images can be at most 2 MB.' } }),
    });
    await screen.findByRole('button', { name: 'Add dish' });
    await fillNew();
    await userEvent.upload(screen.getByLabelText('Add a photo'), new File(['x'], 'misal.jpg', { type: 'image/jpeg' }));
    await screen.findByText('Not saved yet');
    await click('Add dish');
    expect(await screen.findByRole('button', { name: 'Save dish' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Images can be at most 2 MB.');
    await click('Save dish');
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/dishes')).toHaveLength(1);
  });

  it('turns a new count into a difference and needs a reason', async () => {
    const fetchMock = renderApp('/admin/menu/1', { ...API, '/api/admin/dishes/1': dish(1, 'Paneer Tikka', 20), 'POST /api/admin/dishes/1/stock': dish(1, 'Paneer Tikka', 3) });
    const stock = within(await screen.findByRole('region', { name: 'Stock' }));
    await userEvent.click(screen.getByText('Wrong count? Correct it'));
    await type(/Portions you really have/, '3');
    await click('Correct the count');
    expect(screen.getByRole('textbox', { name: 'Why is it different?' })).toHaveAccessibleDescription(/Say why/);
    await type('Why is it different?', 'Spoiled');
    await click('Correct the count');
    expect(await stock.findByText('Running low')).toBeInTheDocument();
    expect(sent(fetchMock, 'POST', '/api/admin/dishes/1/stock')).toEqual([{ type: 'ADJUSTMENT', change: -17, note: 'Spoiled' }]);
    expect(await screen.findByText('Ordered')).toBeInTheDocument();
  });

  it('deletes only after asking', async () => {
    const fetchMock = renderApp('/admin/menu/1', { ...API, '/api/admin/dishes/1': dish(1, 'Paneer Tikka', 20), '/api/admin/dishes': page(), 'DELETE /api/admin/dishes/1': {} });
    await click('Delete…');
    expect(sent(fetchMock, 'DELETE', '/api/admin/dishes/1')).toHaveLength(0);
    await click('Yes, delete Paneer Tikka');
    expect(await screen.findByText('Paneer Tikka was deleted.')).toBeInTheDocument();
  });
});

describe('categories', () => {
  it('moves one up, and says why one cannot be deleted', async () => {
    let list = [starters, breads];
    const put = (id) => (body) => { list = list.map((one) => (one.id === id ? { ...one, ...body } : one)).sort((a, b) => a.displayOrder - b.displayOrder); return {}; };
    const fetchMock = renderApp('/admin/menu/categories', {
      ...API, '/api/admin/categories': () => page(...list), 'PUT /api/admin/categories/1': put(1), 'PUT /api/admin/categories/2': put(2),
      'DELETE /api/admin/categories/1': reply(409, { message: 'Move or delete the dishes in this category first.' }),
    });
    await click('Move Breads up');
    await waitFor(() => expect(sent(fetchMock, 'PUT', '/api/admin/categories/1')).toEqual([{ name: 'Starters', active: true, displayOrder: 2 }]));
    expect(sent(fetchMock, 'PUT', '/api/admin/categories/2')).toEqual([{ name: 'Breads', active: true, displayOrder: 1 }]);
    expect(within(screen.getByRole('list', { name: 'Categories' })).getAllByRole('heading').map((one) => one.textContent)).toEqual(['Breads', 'Starters']);
    await click('More for Starters');
    await click('Delete');
    await click('Yes, delete Starters');
    expect(await screen.findByRole('alert')).toHaveTextContent('Move or delete the dishes');
  });
});
