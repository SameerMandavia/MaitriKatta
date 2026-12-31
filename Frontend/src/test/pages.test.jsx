import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  it('opens the mobile menu and closes it with Escape', async () => {
    renderApp('/nope');
    const toggle = screen.getByRole('button', { name: 'Open menu' });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('shows the FSSAI number and links to every policy', async () => {
    renderApp('/nope');
    expect(await screen.findByText(/12345678901234/)).toBeInTheDocument();
    for (const name of ['Terms & Conditions', 'Privacy Policy', 'Cancellation & Refund Policy']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument();
    }
  });
});
