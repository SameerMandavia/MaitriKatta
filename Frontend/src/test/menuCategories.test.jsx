import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { page, renderApp } from './renderApp.jsx';

const dish = (id, name, category, more) => ({ id, name, description: `About ${name}`, pricePaise: 10000, veg: true, inStock: true, category: { slug: category.toLowerCase(), name: category }, ...more });
const menu = {
  '/api/dishes': page(
    dish(1, 'Samosa', 'Starters'),
    dish(2, 'Chicken Tikka', 'Starters', { veg: false, pricePaise: 28000 }),
    dish(3, 'Garlic Naan', 'Breads'),
    dish(4, 'Chicken Biryani', 'Rice', { veg: false, pricePaise: 30000 }),
  ),
};
const open = async (path = '/menu') => {
  renderApp(path, menu);
  await screen.findByRole('group', { name: 'Category' });
  await screen.findAllByRole('heading', { level: 3 });
};
const tab = (name) => within(screen.getByRole('group', { name: 'Category' })).getByRole('button', { name });
const names = () => screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent).filter((name) => /Samosa|Tikka|Naan|Biryani/.test(name));
const swipe = (from, to, dy = 0) => {
  const list = screen.getByText('About Samosa');
  fireEvent.touchStart(list, { touches: [{ clientX: from, clientY: 100 }] });
  fireEvent.touchEnd(list, { changedTouches: [{ clientX: to, clientY: 100 + dy }] });
};

describe('one category at a time', () => {
  it('opens on the first category, or on the one in the address', async () => {
    await open();
    expect(names()).toEqual(['Samosa', 'Chicken Tikka']);
    expect(tab('Starters')).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens the category of a link', async () => {
    await open('/menu?category=breads');
    expect(names()).toEqual(['Garlic Naan']);
  });

  it('goes on with a tab, the arrows and the button at the end', async () => {
    const user = userEvent.setup();
    await open();
    await user.click(tab('Breads'));
    expect(names()).toEqual(['Garlic Naan']);
    await user.click(screen.getByRole('button', { name: 'Previous category: Starters' }));
    expect(names()).toEqual(['Samosa', 'Chicken Tikka']);
    expect(screen.getByRole('button', { name: 'Previous category' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'Next: Breads' }));
    expect(screen.getByRole('heading', { name: 'Breads' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Next: Rice' }));
    expect(names()).toEqual(['Chicken Biryani']);
    expect(screen.queryByRole('button', { name: /^Next: / })).not.toBeInTheDocument();
  });

  it('goes on with a swipe, but not while scrolling', async () => {
    await open();
    swipe(300, 200, 90);
    swipe(300, 260);
    swipe(200, 300);
    expect(names()).toEqual(['Samosa', 'Chicken Tikka']);
    swipe(300, 200);
    expect(names()).toEqual(['Garlic Naan']);
  });

  it('searches the whole menu, and goes back to the category', async () => {
    const user = userEvent.setup();
    await open('/menu?category=breads');
    await user.type(screen.getByRole('searchbox', { name: 'Search the menu' }), 'chicken');
    expect(names()).toEqual(['Chicken Tikka', 'Chicken Biryani']);
    expect(screen.getByText(/2 dishes found in the whole menu/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to Breads' }));
    expect(names()).toEqual(['Garlic Naan']);
    expect(screen.getByRole('searchbox', { name: 'Search the menu' })).toHaveValue('');
  });

  it('looks through the whole menu for a price', async () => {
    await open('/menu?max=100');
    expect(names()).toEqual(['Samosa', 'Garlic Naan']);
  });

  it('keeps the diet from category to category and passes over empty ones', async () => {
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByRole('button', { name: 'Non-veg' }));
    expect(names()).toEqual(['Chicken Tikka']);
    await user.click(screen.getByRole('button', { name: 'Next: Rice' }));
    expect(names()).toEqual(['Chicken Biryani']);
    await user.click(tab('Breads'));
    expect(screen.getByRole('heading', { name: 'No non-veg dishes in Breads' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See all Breads' }));
    expect(names()).toEqual(['Garlic Naan']);
  });
});
