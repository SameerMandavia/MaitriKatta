import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { page, renderApp, settings } from './renderApp.jsx';

const dish = (id, name, category, more) => ({
  id, name, description: `About ${name}`, pricePaise: 20000, veg: true, inStock: true, left: null, popular: false, bestseller: false, imageUrl: '/x.jpg',
  category: { slug: category.toLowerCase(), name: category }, ...more,
});
const MENU = {
  '/api/dishes': page(
    dish(1, 'Paneer Tikka', 'Starters', { bestseller: true }),
    dish(2, 'Samosa', 'Starters', { left: 3 }),
    dish(3, 'Chakli', 'Starters', { inStock: false, popular: true }),
    dish(4, 'Garlic Naan', 'Breads', { pricePaise: 6500 }),
    dish(5, 'Lassi', 'Drinks'),
  ),
  '/api/settings': { ...settings, maxQuantityPerItem: 4 },
};
const saved = () => JSON.parse(localStorage.getItem('mk_cart'));
const press = async (name, inside = screen) => userEvent.click(await inside.findByRole('button', { name }));
const open = async (name, cart = {}) => {
  localStorage.setItem('mk_cart', JSON.stringify(cart));
  renderApp('/menu', MENU);
  await press(name);
  return within(screen.getByRole('dialog', { name: new RegExp(name) }));
};

describe('the pop-up of a dish', () => {
  beforeEach(() => localStorage.clear());

  it('adds as many as were chosen, and closes', async () => {
    const popup = await open('Paneer Tikka');
    expect(popup.getByRole('heading', { name: /Paneer Tikka/ })).toHaveFocus();
    expect(popup.getByText('About Paneer Tikka')).toBeInTheDocument();
    expect(popup.getByText('Bestseller')).toBeInTheDocument();
    expect(popup.getByRole('button', { name: 'One less' })).toBeDisabled();
    await press('One more', popup);
    await press('Add, ₹400', popup);
    expect(saved()).toEqual({ 1: 2 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('goes no further than what is left, counting the cart', async () => {
    const popup = await open('Samosa', { 2: 1 });
    expect(popup.getByText('1 already in your cart')).toBeInTheDocument();
    await press('One more', popup);
    expect(popup.getByRole('button', { name: 'One more' })).toBeDisabled();
    await press('Add, ₹400', popup);
    expect(saved()).toEqual({ 2: 3 });
    await press('Samosa');
    expect(screen.getByRole('button', { name: 'Only 3 left' })).toBeDisabled();
  });

  it('says when a dish is sold out or at its limit', async () => {
    const popup = await open('Chakli', { 1: 4 });
    expect(popup.getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(popup.queryByRole('group', { name: 'How many' })).not.toBeInTheDocument();
    await press('Close', popup);
    await press('Paneer Tikka');
    expect(screen.getByRole('button', { name: 'Limit of 4' })).toBeDisabled();
  });

  it('suggests dishes of other categories, which stay while they are added', async () => {
    const popup = await open('Paneer Tikka');
    const more = within(popup.getByRole('region', { name: 'Goes well with this' }));
    expect(more.getAllByRole('listitem')).toHaveLength(2);
    await press('Add: Garlic Naan', more);
    expect(more.getByRole('button', { name: 'One more Garlic Naan' })).toHaveFocus();
    expect(saved()).toEqual({ 4: 1 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

it('marks only bestsellers on the menu, and Add does not open the dish', async () => {
  localStorage.clear();
  renderApp('/menu', MENU);
  await press('Add: Paneer Tikka');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getAllByText('Bestseller')).toHaveLength(1);
  expect(screen.getByText('Bestseller').closest('li')).toHaveTextContent('Paneer Tikka');
});
