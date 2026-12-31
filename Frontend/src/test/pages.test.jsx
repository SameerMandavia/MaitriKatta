import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from './renderApp.jsx';

describe('policy pages', () => {
  it('renders Markdown without letting HTML through', async () => {
    renderApp('/policies/terms', {
      '/api/policies/terms': { title: 'Terms', content: '## Orders\n\nBe **kind**. <img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1))' },
    });
    expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument();
    const article = screen.getByRole('article');
    expect(article.querySelector('img')).toBeNull();
    expect(article.querySelector('a')?.getAttribute('href') ?? '').not.toContain('javascript');
    await waitFor(() => expect(document.title).toBe('Terms | Maitri Katta'));
  });

  it('shows the not-found page for an unknown policy or address', async () => {
    renderApp('/policies/nope');
    expect(await screen.findByRole('heading', { name: 'This page does not exist' })).toBeInTheDocument();
  });
});

describe('navigation', () => {
  const customer = { id: 7, name: 'Asha', phone: '+919800000001', email: null, role: 'CUSTOMER' };
  const tabs = () => within(screen.getByRole('navigation', { name: 'Main pages' })).getAllByRole('link').map((link) => link.textContent);

  it.each([
    ['a visitor', null, ['Home', 'Menu', 'Orders', 'Log in']],
    ['a customer', customer, ['Home', 'Menu', 'Orders', 'Account']],
    ['an admin', { ...customer, role: 'ADMIN' }, ['Home', 'Menu', 'Dashboard']],
  ])('has the main pages at the bottom for %s', async (_, user, expected) => {
    if (user) localStorage.setItem('mk_logged_in', '1');
    renderApp('/menu', user ? { '/api/auth/me': user } : {});
    await waitFor(() => expect(tabs()).toEqual(expected));
    expect(within(screen.getByRole('navigation', { name: 'Main pages' })).getByRole('link', { name: 'Menu' })).toHaveAttribute('aria-current', 'page');
  });

  it('leaves the bottom of the checkout to its own bar', async () => {
    localStorage.setItem('mk_logged_in', '1');
    localStorage.setItem('mk_cart', '{"1":1}');
    renderApp('/checkout', { '/api/auth/me': customer });
    await screen.findByRole('heading', { level: 1, name: 'Checkout' });
    expect(screen.queryByRole('navigation', { name: 'Main pages' })).not.toBeInTheDocument();
  });

  it('shows the FSSAI number and links to every policy', async () => {
    renderApp('/nope');
    expect(await screen.findByText(/12345678901234/)).toBeInTheDocument();
    for (const name of ['Terms & Conditions', 'Privacy Policy', 'Cancellation & Refund Policy']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument();
    }
  });
});
