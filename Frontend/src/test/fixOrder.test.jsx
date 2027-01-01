import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { changes, describe as sentence } from '../admin/activity.js';
import { page, renderApp, reply } from './renderApp.jsx';

beforeEach(() => localStorage.setItem('mk_logged_in', '1'));

const admin = { id: 1, name: 'Owner', phone: null, email: 'owner@example.com', role: 'ADMIN' };
const customer = { id: 5, name: 'Asha', phone: '+919800000001', email: null, role: 'CUSTOMER' };
const line = (dishId, name, unitPricePaise, quantity) => ({ dishId, name, veg: true, unitPricePaise, quantity, lineTotalPaise: unitPricePaise * quantity });
const order = (status, more) => ({
  orderNumber: 'MK-1', status, placedAt: new Date().toISOString(), scheduledFor: null, estimatedMinutes: 35,
  items: [line(1, 'Paneer Tikka', 20000, 2), line(2, 'Gajar Halwa', 10000, 1)],
  subtotalPaise: 50000, promoCode: null, discountPaise: 0, moneyOffPaise: 0, moneyOffReason: null, distanceKm: 2.5, deliveryFeePaise: 2000,
  gstRatePercent: 0, gstPaise: 0, totalPaise: 52000, codPaymentStatus: 'PENDING', changeReason: null, cancelReason: null, cancellationFeePaise: 0,
  customerName: 'Asha', customerPhone: '+919800000001', deliveryAddress: 'Flat 1, Some Road, Pune 411001', notes: null, statusHistory: [], review: null, ...more,
});
const URL_ = '/api/admin/orders/MK-1';
const dish = (id, name, pricePaise, inStock = true) => ({ id, name, pricePaise, veg: true, inStock, imageUrl: null, category: { slug: 'sweets', name: 'Sweets' } });
const open = (value, more = {}) => renderApp('/admin/orders/MK-1', {
  '/api/auth/me': admin,
  '/api/dishes': page(dish(3, 'Rasmalai', 9000), dish(4, 'Kulfi', 8000, false)),
  [URL_]: { order: value, version: 7, customerId: 5, cashCollectedAt: null, history: [{ status: 'PLACED', at: value.placedAt, by: 'Asha' }], notes: [], ...more.detail },
  ...more,
});
const sent = (fetchMock, method, action) => fetchMock.mock.calls
  .filter(([url, options]) => options.method === method && new URL(url).pathname === `${URL_}/${action}`).map(([, { body }]) => JSON.parse(body));
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));
const dialog = () => within(screen.getByRole('dialog'));

describe('changing the dishes', () => {
  const preview = { [`POST ${URL_}/dishes/preview`]: ({ items }) => ({ totalPaise: items.length * 1000 }), [`PUT ${URL_}/dishes`]: {} };

  it('takes a dish off, adds one, and saves the total that the server worked out', async () => {
    const fetchMock = open(order('PREPARING'), preview);
    await click('Change dishes');
    expect(dialog().getByRole('button', { name: 'Save changes' })).toHaveAttribute('aria-disabled', 'true');
    expect(dialog().queryByRole('checkbox')).not.toBeInTheDocument();
    await click('One less Gajar Halwa');
    expect(screen.getByRole('button', { name: 'Put back Gajar Halwa' })).toHaveFocus();
    await click('Add a dish');
    await screen.findByRole('button', { name: /Rasmalai/ });
    expect(screen.queryByRole('button', { name: /Kulfi/ })).not.toBeInTheDocument(); // sold out
    await userEvent.type(screen.getByRole('searchbox', { name: 'Which dish?' }), 'rasm{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: 'One more Rasmalai' }));
    expect(await dialog().findByText('₹20')).toBeInTheDocument();
    await click('Save changes');
    expect(dialog().getByRole('textbox', { name: /Reason/ })).toHaveAccessibleDescription('Say why the dishes change.');
    await userEvent.type(dialog().getByRole('textbox', { name: /Reason/ }), 'Halwa ran out');
    await click('Save changes');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent(fetchMock, 'PUT', 'dishes')).toEqual([{
      items: [{ dishId: 1, quantity: 2 }, { dishId: 3, quantity: 2 }], reason: 'Halwa ran out', returnToStock: false, expectedTotalPaise: 2000, version: 7,
    }]);
  });

  it('says why it cannot be done', async () => {
    const fetchMock = open(order('PLACED'), { ...preview, [`POST ${URL_}/dishes/preview`]: reply(409, { message: 'Only 1 more of Paneer Tikka in stock.' }) });
    await click('Change dishes');
    await click('One more Paneer Tikka');
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 more of Paneer Tikka');
    for (const name of ['One less Gajar Halwa', 'One less Paneer Tikka', 'One less Paneer Tikka', 'One less Paneer Tikka']) await click(name);
    expect(screen.getByRole('alert')).toHaveTextContent('Leave at least one dish');
    await userEvent.type(dialog().getByRole('textbox', { name: /Reason/ }), 'x');
    await click('Save changes');
    expect(sent(fetchMock, 'PUT', 'dishes')).toEqual([]);
  });
});

describe('money off', () => {
  it('takes an amount off, with a reason', async () => {
    const fetchMock = open(order('OUT_FOR_DELIVERY'), { [`PUT ${URL_}/money-off`]: {} });
    await click('Money off');
    await click('Free delivery');
    await click('Other');
    await userEvent.type(dialog().getByRole('textbox', { name: 'Amount (₹)' }), '900');
    await click('Take money off');
    expect(dialog().getByRole('textbox', { name: 'Amount (₹)' })).toHaveAccessibleDescription(/you cannot take off more/);
    await click('₹100');
    expect(dialog().getByText('₹420')).toBeInTheDocument();
    await userEvent.type(dialog().getByRole('textbox', { name: /Why/ }), 'Late');
    await click('Take ₹100 off');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent(fetchMock, 'PUT', 'money-off')).toEqual([{ amountPaise: 10000, reason: 'Late', version: 7 }]);
  });

  it('can be taken back', async () => {
    const fetchMock = open(order('PLACED', { moneyOffPaise: 7500, moneyOffReason: 'Late', totalPaise: 44500 }), { [`PUT ${URL_}/money-off`]: {} });
    await click('Money off');
    expect(dialog().getByRole('textbox', { name: 'Amount (₹)' })).toHaveValue('75');
    await click('Take back the ₹75');
    expect(sent(fetchMock, 'PUT', 'money-off')).toEqual([{ amountPaise: 0, reason: null, version: 7 }]);
  });
});

describe('delivery details', () => {
  it('corrects the words of an address', async () => {
    const fetchMock = open(order('PREPARING'), { [`PUT ${URL_}/delivery`]: reply(409, { message: 'This order was changed in the meantime.' }) });
    await click('Change delivery details');
    const phone = dialog().getByRole('textbox', { name: 'Mobile number' });
    expect(phone).toHaveValue('9800000001');
    await userEvent.clear(phone);
    await click('Save details');
    expect(phone).toHaveAccessibleDescription(/valid 10-digit/);
    await userEvent.type(phone, '9800000002');
    await click('Save details');
    expect(await screen.findByRole('alert')).toHaveTextContent('in the meantime');
    expect(sent(fetchMock, 'PUT', 'delivery')).toEqual([{ name: 'Asha', phone: '9800000002', address: 'Flat 1, Some Road, Pune 411001', version: 7 }]);
  });

  it('shows the new fee of another place before saving it', async () => {
    const fetchMock = open(order('PREPARING'), {
      [`POST ${URL_}/delivery/preview`]: { totalPaise: 54000, deliveryFeePaise: 4000, distanceKm: 4.2 }, [`PUT ${URL_}/delivery`]: {},
    });
    await click('Change delivery details');
    await userEvent.click(dialog().getByRole('checkbox'));
    for (const [name, text] of [['Flat, house or building', 'B 4'], ['Street and area', 'Lake Road'], ['City', 'Pune'], ['Pincode', '411002']]) {
      await userEvent.type(dialog().getByRole('textbox', { name }), text);
    }
    await click('Check the new place');
    expect(await dialog().findByText(/4.2 km away. Delivery: ₹40/)).toBeInTheDocument();
    await click('Save details');
    expect(sent(fetchMock, 'PUT', 'delivery')[0]).toMatchObject({ place: { line1: 'B 4', pincode: '411002' }, expectedTotalPaise: 54000 });
  });
});

describe('the rest of an order', () => {
  it('undoes the last step', async () => {
    const fetchMock = open(order('PREPARING'), { [`POST ${URL_}/undo`]: {} });
    await click('Undo last step');
    expect(sent(fetchMock, 'POST', 'undo')).toEqual([{ status: 'PREPARING' }]);
  });

  it('offers only what is still possible', async () => {
    open(order('DELIVERED', { codPaymentStatus: 'COLLECTED' }));
    await screen.findByRole('heading', { name: 'Staff notes' });
    for (const name of ['Undo last step', 'Change dishes', 'Change delivery details', 'Money off']) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
  });

  it('keeps staff notes', async () => {
    const fetchMock = open(order('PLACED'), { detail: { notes: [{ id: 1, text: 'Ring twice', at: '2027-01-01T09:00:00Z', by: 'Ravi' }] }, [`POST ${URL_}/notes`]: {} });
    expect(await screen.findByText('Ring twice')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'New note' }), 'Called back');
    await click('Add note');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New note' })).toHaveValue(''));
    expect(sent(fetchMock, 'POST', 'notes')).toEqual([{ text: 'Called back' }]);
  });

  it('tells the customer what changed', async () => {
    renderApp('/orders/MK-1', { '/api/auth/me': customer, '/api/orders/MK-1': order('PREPARING', { changeReason: 'Halwa ran out', moneyOffPaise: 5000, moneyOffReason: 'Sorry, late' }) });
    expect(await screen.findByText('Halwa ran out')).toBeInTheDocument();
    expect(screen.getByText('−₹50')).toBeInTheDocument();
    expect(screen.getByText('Sorry, late')).toBeInTheDocument();
  });

  it('reads well in the activity log', () => {
    const entry = { actorId: 1, entityId: 'MK-1', oldValue: 'PREPARING', newValue: 'PLACED', action: 'ORDER_STEP_UNDONE' };
    expect(Object.values(sentence(entry)).slice(0, 3).join(' ')).toBe('moved order MK-1 back to “New”');
    expect(changes(entry)).toEqual({ was: [], now: [] });
    expect(changes({ ...entry, action: 'ORDER_NOTE_ADDED', oldValue: null, newValue: null })).toEqual({ was: [], now: [] });
  });
});
