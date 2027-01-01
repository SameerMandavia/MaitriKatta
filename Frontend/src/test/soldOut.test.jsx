import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { page, renderApp } from './renderApp.jsx';

const starters = { slug: 'starters', name: 'Starters' };
const dish = (id, name, more) => ({ id, name, description: `About ${name}`, pricePaise: 20000, veg: true, inStock: true, left: null, popular: true, imageUrl: '/x.jpg', category: starters, ...more });
const MENU = {
  '/api/dishes': page(dish(1, 'Samosa', { inStock: false }), dish(2, 'Paneer Tikka', { left: 1 }), dish(3, 'Kothimbir Vadi')),
};
const cart = (quantities) => localStorage.setItem('mk_cart', JSON.stringify(quantities));
const card = (name) => within(screen.getByText(`About ${name}`).closest('li'));

describe('dishes that are sold out or nearly so', () => {
  beforeEach(() => localStorage.clear());

  it('come last on the menu, and say so when they are in the cart', async () => {
    cart({ 1: 1 });
    renderApp('/menu', MENU);
    await screen.findByText('About Samosa');
    const order = [...document.querySelectorAll('main section li h3')].map((heading) => heading.textContent).filter((name) => /Samosa|Paneer|Vadi/.test(name));
    expect(order.slice(0, 3)).toEqual(['Paneer Tikka', 'Kothimbir Vadi', 'Samosa']);
    expect(card('Samosa').getByText('Sold out')).toBeInTheDocument();
  });

  it('show the last portions, and cannot be added beyond them', async () => {
    renderApp('/menu', MENU);
    await screen.findByText('About Paneer Tikka');
    expect(card('Paneer Tikka').getByText('Only 1 left')).toBeInTheDocument();
    expect(card('Kothimbir Vadi').queryByText(/left/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add: Paneer Tikka' }));
    expect(card('Paneer Tikka').getByRole('button', { name: 'One more Paneer Tikka' })).toBeDisabled();
  });

  it('are left off the turntable', async () => {
    renderApp('/', MENU);
    const hero = within(screen.getByRole('region', { name: 'Popular dishes on a turntable' }));
    expect(await hero.findByText('About Paneer Tikka')).toBeInTheDocument();
  });

  it('keep the cart from checkout while it asks for too many', async () => {
    cart({ 2: 2, 3: 1 });
    renderApp('/cart', MENU);
    expect(await screen.findByText('Only 1 left. Take fewer to continue.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'One less Paneer Tikka' }));
    expect(screen.getAllByRole('link', { name: /Go to checkout/ }).length).toBeGreaterThan(0);
  });
});
