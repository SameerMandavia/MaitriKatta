import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CountUp from '../components/CountUp.jsx';
import { rememberCelebrated, wasCelebrated } from '../lib/celebrated.js';
import { flyToCart } from '../lib/flyToCart.js';
import { page, renderApp } from './renderApp.jsx';

const motion = (reduced) => vi.stubGlobal('matchMedia', (query) => ({ matches: query.includes('reduced-motion') && reduced, addEventListener() {}, removeEventListener() {} }));
const dish = (id, name, category) => ({ id, name, description: '', pricePaise: 10000, veg: true, inStock: true, category: { slug: category.toLowerCase(), name: category } });

afterEach(() => {
  delete HTMLElement.prototype.animate;
  document.body.replaceChildren();
});

describe('numbers that count up', () => {
  it('start at nothing and end at the value, with the value for screen readers at once', async () => {
    motion(false);
    const { container } = render(<CountUp value={1234} format={(n) => `₹${n}`} />);
    expect(container.querySelector('[aria-hidden]')).toHaveTextContent('₹0');
    expect(container.querySelector('span > span:not([aria-hidden])')).toHaveTextContent('₹1234');
    await waitFor(() => expect(container).toHaveTextContent(/^₹1234$/));
  });

  it('go on to a new value', async () => {
    motion(false);
    const { container, rerender } = render(<CountUp value={5} />);
    await waitFor(() => expect(container).toHaveTextContent(/^5$/));
    rerender(<CountUp value={8} />);
    await waitFor(() => expect(container).toHaveTextContent(/^8$/));
  });

  it('stand still for people who want less motion', () => {
    motion(true);
    const { container } = render(<CountUp value={1234} />);
    expect(container).toHaveTextContent(/^1234$/);
  });
});

describe('a dish that flies to the cart', () => {
  const setUp = () => {
    const runs = [];
    HTMLElement.prototype.animate = vi.fn(function animate() {
      const run = { element: this };
      runs.push(run);
      return run;
    });
    document.body.innerHTML = '<a data-cart href="/cart">1</a><img src="/x.jpg" alt="">';
    flyToCart(document.querySelector('img'));
    return runs;
  };

  it('makes the cart answer when it lands', () => {
    motion(false);
    const runs = setUp();
    expect(runs).toHaveLength(1);
    runs[0].onfinish();
    expect(runs[1].element).toHaveAttribute('data-cart');
    expect(document.querySelectorAll('img')).toHaveLength(1);
  });

  it('stays where it is for people who want less motion', () => {
    motion(true);
    expect(setUp()).toHaveLength(0);
  });
});

it('marks only the chosen category', async () => {
  renderApp('/menu', { '/api/dishes': page(dish(1, 'Samosa', 'Starters'), dish(2, 'Garlic Naan', 'Breads')) });
  const group = await screen.findByRole('group', { name: 'Category' });
  const breads = await within(group).findByRole('button', { name: 'Breads' });
  await userEvent.click(breads);
  expect(group.querySelectorAll('[data-marker]')).toHaveLength(1);
  expect(breads).toContainElement(group.querySelector('[data-marker]'));
});

it('celebrates an order once', () => {
  expect(wasCelebrated('MK-1')).toBe(false);
  rememberCelebrated('MK-1');
  expect(wasCelebrated('MK-1')).toBe(true);
  expect(wasCelebrated('MK-2')).toBe(false);
});
