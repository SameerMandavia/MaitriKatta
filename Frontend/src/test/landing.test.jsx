import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { offerDish } from '../lib/offerDish.js';
import { closingTime, groupDays } from '../lib/openingHours.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const popular = async () => within(await screen.findByRole('region', { name: 'Popular right now' }));
const hero = () => within(screen.getByRole('region', { name: 'Popular dishes on a turntable' }));
const dish = (id, name, more) => ({ id, name, description: `About ${name}`, pricePaise: 10000, veg: true, inStock: true, imageUrl: '/x.jpg', ...more });

describe('landing page', () => {
  it('shows popular dishes with price, veg mark and stock', async () => {
    renderApp('/');
    const tile = (await (await popular()).findByRole('heading', { name: 'Paneer Tikka' })).closest('li');
    expect(tile).toHaveTextContent('₹249.50');
    expect(within(tile).getByRole('button', { name: /Sold out/ })).toBeDisabled();
    expect(within(tile).getByRole('img', { name: 'Veg' })).toBeInTheDocument();
  });

  it('leaves out offers and testimonials when there are none', async () => {
    renderApp('/');
    await (await popular()).findByText('Paneer Tikka');
    expect(screen.queryByRole('heading', { name: 'Special offers' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'What people say' })).not.toBeInTheDocument();
  });

  it('shows running offers', async () => {
    renderApp('/', {
      '/api/offers': page({ id: 1, title: 'Lunch thali', description: 'Until 3 pm', pricePaise: 19900, endsAt: '2027-01-20T18:29:00Z' }),
    });
    const offer = (await screen.findByText('Lunch thali')).closest('li');
    expect(offer).toHaveTextContent('₹199');
    expect(offer).toHaveTextContent('Until 20 January');
  });

  it('leads into the categories of the menu once the large photo is there', async () => {
    renderApp('/', { '/api/dishes': page(dish(1, 'Naan', { category: { slug: 'breads', name: 'Breads' } }), dish(2, 'Lassi', { category: { slug: 'drinks', name: 'Drinks' } })) });
    await hero().findByText('About Naan');
    const section = within(screen.getByRole('region', { name: 'What are you hungry for?' }));
    expect(section.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.load(document.querySelector('img[fetchpriority=high]'));
    expect(await section.findByRole('link', { name: 'Drinks' })).toHaveAttribute('href', '/menu?category=drinks');
  });

  it('finds the dish that an offer is about', () => {
    const dishes = [dish(1, 'Dal Makhani'), dish(2, 'Chicken Biryani')];
    expect(offerDish({ title: 'Family night', description: 'On any two biryanis' }, dishes).id).toBe(2);
    expect(offerDish({ title: 'Lunch thali', description: 'Two curries and rice' }, dishes)).toBeUndefined();
  });

  it('lets the visitor retry when dishes cannot be loaded', async () => {
    let calls = 0;
    renderApp('/', {
      '/api/dishes': () => (calls++ === 0 ? reply(500, { message: 'Something broke.' }) : page({ id: 1, name: 'Dal Tadka', pricePaise: 17900, veg: true, inStock: true })),
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Something broke.');
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await (await popular()).findByText('Dal Tadka')).toBeInTheDocument();
  });

  it('shows split shifts, closed weekdays and only future closed days', async () => {
    renderApp('/');
    const table = await screen.findByRole('table');
    expect(within(table).getByRole('row', { name: /Monday/ })).toHaveTextContent('Closed');
    expect(within(table).getByRole('row', { name: /Tuesday to Sunday/ })).toHaveTextContent('11:00 am to 3:00 pm, 6:00 pm to 11:00 pm');
    expect(screen.getByText(/Republic Day/)).toBeInTheDocument();
    expect(screen.queryByText(/Past holiday/)).not.toBeInTheDocument();
  });

  it('takes days with the same hours together, and knows when it closes', () => {
    expect(groupDays(settings.openingHours).map(([first, last]) => [first, last])).toEqual([['MONDAY', 'MONDAY'], ['TUESDAY', 'SUNDAY']]);
    const at = (time) => closingTime(settings.openingHours, new Date(`2027-01-05T${time}:00+05:30`)); // a Tuesday
    expect([at('12:00'), at('16:00'), at('22:59'), at('23:00')]).toEqual(['3 pm', undefined, '11 pm', undefined]);
  });

  it('says when a closed restaurant opens next, in Indian time', async () => {
    renderApp('/', { '/api/restaurant/status': { open: false, nextOpening: '2027-01-04T05:30:00Z' } });
    expect(await screen.findByText(/^Closed\. Opens Monday,? (at )?11:00\s?am/i)).toBeInTheDocument();
  });

  it('keeps a dismissed announcement hidden until the text changes', async () => {
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Dismiss announcement' }));
    expect(screen.queryByText('Free delivery today')).not.toBeInTheDocument();
    renderApp('/', { '/api/settings': { ...settings, announcementText: 'New dishes this week' } });
    expect(await screen.findByText('New dishes this week')).toBeInTheDocument();
  });
});

describe('turntable', () => {
  const dishes = page(dish(1, 'Dal Tadka'), dish(2, 'Samosa (2 pcs)'), dish(3, 'Naan'));
  const shown = () => hero().getByRole('heading', { level: 2 });

  it('turns to the next and previous dish and goes round in both directions', async () => {
    renderApp('/', { '/api/dishes': dishes });
    await hero().findByText('Dal Tadka');
    await userEvent.click(hero().getByRole('button', { name: 'Next dish' }));
    expect(shown()).toHaveAccessibleName('Samosa (2 pcs)');
    expect(hero().getByText('About Samosa (2 pcs)')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(shown()).toHaveAccessibleName('Naan');
  });

  it('still welcomes the visitor when dishes cannot be loaded', async () => {
    renderApp('/', { '/api/dishes': reply(500, { message: 'Something broke.' }) });
    expect(await hero().findByRole('link', { name: 'Order Now' })).toHaveAttribute('href', '/menu');
    expect(hero().queryByRole('button')).not.toBeInTheDocument();
  });

  it('adds the dish on show to the cart, up to the limit, and remembers it', async () => {
    renderApp('/', { '/api/dishes': dishes });
    await screen.findByText('Free delivery today'); // the limit comes with the settings
    const button = await hero().findByRole('button', { name: 'Add to cart: Dal Tadka' });
    expect(screen.getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument();
    await userEvent.click(button);
    expect(screen.getByRole('link', { name: 'Cart, 1 item' })).toBeInTheDocument();
    await userEvent.click(button);
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Limit of 2');
    expect(JSON.parse(localStorage.getItem('mk_cart'))).toEqual({ 1: 2 });
  });

  it('ignores a damaged saved cart', async () => {
    localStorage.setItem('mk_cart', '{"1":2,"2":-4,"3":"x"}');
    renderApp('/');
    expect(screen.getByRole('link', { name: 'Cart, 2 items' })).toBeInTheDocument();
  });
});

describe('contact form', () => {
  const fill = async ({ phone = '98123 45678' } = {}) => {
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Asha');
    await userEvent.type(screen.getByRole('textbox', { name: 'Mobile number' }), phone);
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
  };
  const open = async () => userEvent.click(await screen.findByRole('button', { name: 'Write to us' }));
  const posts = (fetchMock) => fetchMock.mock.calls.filter(([, { method }]) => method === 'POST');

  it('checks the fields before sending and focuses the first mistake', async () => {
    const fetchMock = renderApp('/');
    await open();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await fill({ phone: '12345' });
    const phone = screen.getByRole('textbox', { name: 'Mobile number' });
    expect(phone).toHaveFocus();
    expect(phone).toHaveAccessibleDescription('Enter a valid 10-digit Indian mobile number.');
    expect(posts(fetchMock)).toHaveLength(0);
  });

  it('sends the message and confirms it', async () => {
    const fetchMock = renderApp('/', { 'POST /api/contact-messages': reply(204) });
    await open();
    await fill();
    expect(await screen.findByText('Message sent')).toBeInTheDocument();
    expect(JSON.parse(posts(fetchMock)[0][1].body)).toEqual({ name: 'Asha', phone: '98123 45678', message: 'Hello' });
  });

  it('opens from the link in the footer', async () => {
    renderApp('/menu');
    await userEvent.click(screen.getByRole('link', { name: 'Send a message' }));
    expect(await screen.findByRole('textbox', { name: 'Mobile number' })).toBeInTheDocument();
  });

  it('keeps what was typed when the server refuses', async () => {
    renderApp('/', { 'POST /api/contact-messages': reply(429, { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' }) });
    await open();
    await fill();
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Hello');
  });
});
