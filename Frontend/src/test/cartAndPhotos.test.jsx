import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Photo from '../components/Photo.jsx';
import { photoCopies } from '../lib/photoSizes.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const dish = (id, name, slug, pricePaise) => ({ id, name, description: '', pricePaise, veg: true, inStock: true, popular: true, imageUrl: null, category: { slug, name: slug } });
const API = { '/api/dishes': page(dish(1, 'Naan', 'Breads', 6000), dish(2, 'Lassi', 'Drinks', 7950)), '/api/settings': settings };
const saved = () => JSON.parse(localStorage.getItem('mk_cart'));

/** What a browser does here when another tab has written to the storage. */
function otherTabSaves(cart) {
  const newValue = cart && JSON.stringify(cart);
  if (cart) localStorage.setItem('mk_cart', newValue);
  else localStorage.clear();
  act(() => { fireEvent(window, new StorageEvent('storage', { key: cart ? 'mk_cart' : null, newValue })); });
}

describe('the cart in two tabs', () => {
  it('keeps the dishes of both', async () => {
    renderApp('/menu', API);
    await userEvent.click(await screen.findByRole('button', { name: 'Add: Naan' }));
    otherTabSaves({ 1: 1, 2: 1 });
    expect(screen.getByRole('link', { name: 'Cart, 2 items' })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'One more Naan' })[0]);
    expect(saved()).toEqual({ 1: 2, 2: 1 });
  });

  it('is empty here after it was emptied there', async () => {
    localStorage.setItem('mk_cart', '{"1":1}');
    renderApp('/menu', API);
    await screen.findByRole('link', { name: 'Cart, 1 item' });
    otherTabSaves(null);
    expect(screen.getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument();
  });
});

describe('the menu', () => {
  it('shows what is in the cart at the bottom', async () => {
    renderApp('/menu', API);
    await userEvent.click(await screen.findByRole('button', { name: 'Add: Naan' }));
    await userEvent.click(screen.getByRole('button', { name: 'Drinks' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add: Lassi' }));
    expect(screen.getByRole('link', { name: '2 items, ₹139.50 View cart' })).toHaveAttribute('href', '/cart');
  });

  it('chooses a category in the row', async () => {
    renderApp('/menu', API);
    const row = within(await screen.findByRole('group', { name: 'Category' }));
    await userEvent.click(await row.findByRole('button', { name: 'Drinks' }));
    expect(row.getByRole('button', { name: 'Drinks' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('heading', { name: 'Naan' })).not.toBeInTheDocument();
  });
});

describe('photos', () => {
  it('offers small copies of the photos of the site, and leaves others alone', () => {
    expect(photoCopies('/images/dishes/naan.jpg')).toMatch(/^\/images\/dishes\/naan-240\.webp 240w, .*naan-800\.webp 800w$/);
    for (const other of ['http://localhost:8080/uploads/a.jpg', '/images/empty-plate.svg', 'blob:x', null, undefined]) expect(photoCopies(other)).toBeFalsy();
    const { container } = render(<Photo url="/uploads/a.webp" sizes="5rem" />);
    expect(container.querySelector('img').getAttributeNames()).not.toContain('srcset');
  });
});

describe('announcement', () => {
  it('shows the last one at once, and goes when there is none any more', async () => {
    localStorage.setItem('mk_last_announcement', 'Free delivery');
    renderApp('/cart', { ...API, '/api/settings': { ...settings, announcementText: null } });
    expect(screen.getByText('Free delivery')).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByText('Free delivery')).not.toBeInTheDocument());
    await vi.waitFor(() => expect(localStorage.getItem('mk_last_announcement')).toBe(''));
  });

  it('does not keep an empty bar when the settings cannot be loaded', async () => {
    renderApp('/cart', { ...API, '/api/settings': reply(500, {}) });
    await vi.waitFor(() => expect(document.querySelector('.h-14.bg-peach')).toBeNull());
  });
});
