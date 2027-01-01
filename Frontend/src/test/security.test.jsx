import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { appLink } from '../admin/TwoStep.jsx';
import { reportProblem } from '../lib/problems.js';
import { page, renderApp, reply, settings } from './renderApp.jsx';

const owner = { id: 1, name: 'Owner', email: 'owner@example.com', enabled: true, twoStep: false, createdAt: '2026-12-01T06:30:00Z' };
const customer = { id: 7, name: 'Asha', phone: '+919800000001', role: 'CUSTOMER' };
const loggedOut = reply(401, { code: 'UNAUTHENTICATED', message: 'Log in first.' });
const withCodes = { '/api/settings': { ...settings, phoneCodes: true } };
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));
const type = (label, text) => userEvent.type(screen.getByLabelText(label), text);
const sent = (fetchMock, path) => fetchMock.mock.calls.filter(([url, { method }]) => method !== 'GET' && new URL(url).pathname === path)
  .map(([, { body }]) => body && JSON.parse(body));

describe('the second step for staff', () => {
  it('asks for the code only when the account has one', async () => {
    const fetchMock = renderApp('/admin', {
      '/api/auth/me': loggedOut,
      'POST /api/auth/login': ({ code }) =>
        code === '123456' ? { ...owner, role: 'ADMIN' }
          : code ? reply(401, { code: 'WRONG_CODE', message: 'This code is not correct.' })
            : reply(401, { code: 'CODE_NEEDED', message: 'Enter the code.' }),
    });
    await userEvent.type(await screen.findByLabelText('Email'), 'owner@example.com');
    await type('Password', 'my-own-password');
    expect(screen.queryByLabelText(/^Code/)).not.toBeInTheDocument();
    await click('Log in');
    expect(await screen.findByLabelText(/^Code/)).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await type(/^Code/, '999999');
    await click('Log in');
    expect(await screen.findByRole('alert')).toHaveTextContent('This code is not correct.');
    await userEvent.clear(screen.getByLabelText(/^Code/));
    await type(/^Code/, '123456');
    await click('Log in');
    await vi.waitFor(() => expect(screen.queryByLabelText('Password')).not.toBeInTheDocument());
    expect(sent(fetchMock, '/api/auth/login').map(({ code }) => code)).toEqual([undefined, '999999', '123456']);
  });

  it('is set up with the app, and shows the recovery codes until they are written down', async () => {
    localStorage.setItem('mk_logged_in', '1');
    let twoStep = false;
    renderApp('/admin/settings/staff', {
      '/api/auth/me': { ...owner, role: 'ADMIN' },
      '/api/admin/staff': () => [{ ...owner, twoStep }],
      'POST /api/admin/staff/me/two-step': { secret: 'ABCDEFGHIJKLMNOP' },
      'POST /api/admin/staff/me/two-step/confirm': ({ code }) => {
        if (code !== '123456') return reply(401, { code: 'WRONG_CODE', message: 'This code is not correct.' });
        twoStep = true;
        return { recoveryCodes: ['aaaa-bbbb', 'cccc-dddd'] };
      },
    });
    await click('More for Owner');
    await click('Add a second step');
    await type('Your own password', 'my-own-password');
    await click('Continue');
    expect(await screen.findByRole('img', { name: 'QR code for the app' })).toBeInTheDocument();
    expect(screen.getByText('ABCD EFGH IJKL MNOP')).toBeInTheDocument();
    await type(/6 digits/, '000000');
    await click('Switch it on');
    expect(await screen.findByLabelText(/6 digits/)).toHaveAccessibleDescription('This code is not correct.'); // and still logged in
    await userEvent.clear(screen.getByLabelText(/6 digits/));
    await type(/6 digits/, '123456');
    await click('Switch it on');
    const codes = await screen.findByRole('list', { name: 'Recovery codes' });
    expect(within(codes).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['aaaa-bbbb', 'cccc-dddd']);
    expect(await screen.findByText('Logs in with a password and a code')).toBeInTheDocument();
    await click('I have them');
    expect(screen.queryByRole('list', { name: 'Recovery codes' })).not.toBeInTheDocument();
    await click('More for Owner');
    expect(await screen.findByRole('button', { name: 'Remove second step' })).toBeInTheDocument();
  });

  it('writes the link as authenticator apps read it', () => {
    expect(appLink('ABCD', 'a+b@example.com')).toBe('otpauth://totp/Maitri%20Katta%3Aa%2Bb%40example.com?secret=ABCD&issuer=Maitri%20Katta');
  });
});

describe('codes by text message', () => {
  it('checks the number before the account is made', async () => {
    const fetchMock = renderApp('/signup', {
      ...withCodes, '/api/auth/me': loggedOut,
      'POST /api/auth/codes': reply(204, null),
      'POST /api/auth/register': ({ code }) => (code === '123456' ? customer : reply(400, { message: 'Check.', fieldErrors: { code: 'This code is not correct.' } })),
    });
    await screen.findByRole('button', { name: 'Text me a code' });
    await type('Your name', 'Asha');
    await type('Mobile number', '98000 00001');
    await type(/^Password/, 'long-enough');
    await userEvent.click(screen.getByRole('checkbox'));
    await click('Text me a code');
    expect(await screen.findByRole('heading', { level: 1, name: 'Check your phone' })).toBeInTheDocument();
    expect(sent(fetchMock, '/api/auth/codes')).toEqual([{ phone: '98000 00001', purpose: 'SIGN_UP' }]);
    await click(/^Send it again in/); // too early
    expect(sent(fetchMock, '/api/auth/codes')).toHaveLength(1);
    await type('Code from the message', '12');
    await click('Create account');
    expect(sent(fetchMock, '/api/auth/register')).toHaveLength(0);
    await type('Code from the message', '3457');
    await click('Create account');
    expect(await screen.findByLabelText('Code from the message')).toHaveAccessibleDescription(/not correct/);
    await userEvent.clear(screen.getByLabelText('Code from the message'));
    await type('Code from the message', '123456');
    await click('Create account');
    await vi.waitFor(() => expect(screen.queryByLabelText('Code from the message')).not.toBeInTheDocument());
    expect(sent(fetchMock, '/api/auth/register').at(-1)).toMatchObject({ name: 'Asha', phone: '98000 00001', code: '123456' });
  });

  const fill = async (password) => {
    await screen.findByRole('button', { name: 'Text me a code' });
    await type('Your name', 'Asha');
    await type('Mobile number', '9800000001');
    await type(/^Password/, password);
    await userEvent.click(screen.getByRole('checkbox'));
    await click('Text me a code');
  };

  it('measures passwords as the server does', async () => {
    const fetchMock = renderApp('/signup', { ...withCodes, '/api/auth/me': loggedOut });
    await fill('पासवर्ड'.repeat(4)); // 28 characters, 84 bytes
    expect(screen.getByLabelText(/^Password/)).toHaveAccessibleDescription(/too long/);
    expect(sent(fetchMock, '/api/auth/codes')).toHaveLength(0);
  });

  it('goes back to the first step for an error that belongs there, and keeps the code', async () => {
    let answer = reply(400, { message: 'Check.', fieldErrors: { password: 'This password is too long.' } });
    const fetchMock = renderApp('/signup', { ...withCodes, '/api/auth/me': loggedOut, 'POST /api/auth/codes': reply(204, null), 'POST /api/auth/register': () => answer });
    await fill('long-enough');
    await userEvent.type(await screen.findByLabelText('Code from the message'), '123456');
    await click('Create account');
    const password = await screen.findByLabelText(/^Password/);
    expect(password).toHaveAccessibleDescription(/too long/);
    expect(password).toHaveFocus();
    answer = customer;
    await userEvent.type(password, '!');
    await click('Text me a code');
    await screen.findByLabelText('Code from the message');
    expect(sent(fetchMock, '/api/auth/codes')).toHaveLength(1); // the first code still works
    await click('Create account');
    await vi.waitFor(() => expect(screen.queryByLabelText('Code from the message')).not.toBeInTheDocument());
  });

  it('sends the proof of not being a robot, and says when there is none', async () => {
    let works = false;
    const turnstile = {
      render: vi.fn((place, options) => { setTimeout(() => (works ? options.callback('token-1') : options['error-callback']())); return 'widget'; }),
      remove: vi.fn(),
    };
    const append = vi.spyOn(document.head, 'append').mockImplementation((script) => {
      expect(script.src).toMatch(/^https:\/\/challenges\.cloudflare\.com\//);
      window.turnstile = turnstile;
      setTimeout(script.onload);
    });
    const fetchMock = renderApp('/signup', { '/api/settings': { ...settings, phoneCodes: true, robotCheckKey: 'site-key' }, '/api/auth/me': loggedOut, 'POST /api/auth/codes': reply(204, null) });
    await fill('long-enough');
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a robot/);
    expect(sent(fetchMock, '/api/auth/codes')).toHaveLength(0);
    works = true;
    await click('Text me a code');
    await screen.findByLabelText('Code from the message');
    expect(sent(fetchMock, '/api/auth/codes')).toEqual([{ phone: '9800000001', purpose: 'SIGN_UP', robotToken: 'token-1' }]);
    expect(turnstile.remove).toHaveBeenCalledTimes(2);
    append.mockRestore();
    delete window.turnstile;
  });

  it('lets a customer choose a new password', async () => {
    const fetchMock = renderApp('/login', {
      ...withCodes, '/api/auth/me': loggedOut, 'POST /api/auth/codes': reply(204, null), 'POST /api/auth/password-reset': customer,
    });
    await userEvent.click(await screen.findByRole('link', { name: 'Forgot your password?' }));
    await screen.findByRole('heading', { level: 1, name: 'Forgot your password?' }); // the login page has a mobile number too
    await userEvent.type(await screen.findByLabelText('Mobile number'), '9800000001');
    await click('Text me a code');
    await userEvent.type(await screen.findByLabelText('Code from the message'), '123456');
    await type(/^New password/, 'a-new-password');
    await click('Save and log in');
    await vi.waitFor(() => expect(sent(fetchMock, '/api/auth/password-reset')).toEqual([{ phone: '9800000001', code: '123456', password: 'a-new-password' }]));
    await vi.waitFor(() => expect(screen.queryByLabelText(/^New password/)).not.toBeInTheDocument());
  });

  it('lets staff give the code by phone while messages are off', async () => {
    const fetchMock = renderApp('/login', { '/api/settings': { ...settings, phoneCodes: false, restaurantPhone: '+919811111111' }, '/api/auth/me': loggedOut, 'POST /api/auth/password-reset': customer });
    await userEvent.click(await screen.findByRole('link', { name: 'Forgot your password?' }));
    await screen.findByRole('heading', { level: 1, name: 'Forgot your password?' });
    expect(screen.getByText(/Call us and we give you a code/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Text me a code' })).not.toBeInTheDocument();
    await userEvent.type(await screen.findByLabelText('Mobile number'), '9800000001');
    await click('Save and log in');
    expect(screen.getByLabelText('Your code')).toHaveAccessibleDescription(/Enter the 6 digits/);
    await userEvent.type(screen.getByLabelText('Your code'), '123 456');
    await type(/^New password/, 'a-new-password');
    await click('Save and log in');
    await vi.waitFor(() => expect(sent(fetchMock, '/api/auth/password-reset')).toHaveLength(1));
  });

  it('takes a code that staff sent, without asking for another one', async () => {
    const fetchMock = renderApp('/reset-password', { ...withCodes, '/api/auth/me': loggedOut, 'POST /api/auth/password-reset': customer });
    await click('I already have a code');
    await userEvent.type(screen.getByLabelText('Mobile number'), '9800000001');
    await userEvent.type(screen.getByLabelText('Your code'), '123456');
    await type(/^New password/, 'a-new-password');
    await click('Save and log in');
    await vi.waitFor(() => expect(sent(fetchMock, '/api/auth/password-reset')).toHaveLength(1));
    expect(sent(fetchMock, '/api/auth/codes')).toEqual([]);
  });
});

describe('problems', () => {
  it('are reported once, without what is not a mistake', () => {
    const fetchMock = vi.fn(async () => ({}));
    vi.stubGlobal('fetch', fetchMock);
    reportProblem(new TypeError('x is undefined'));
    reportProblem(new TypeError('x is undefined'));
    reportProblem(Object.assign(new Error('Sold out'), { status: 409 }));
    reportProblem(new TypeError('Failed to fetch dynamically imported module: /assets/a.js'));
    reportProblem('ResizeObserver loop limit exceeded');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ message: 'TypeError: x is undefined', path: '/' });
    for (let i = 0; i < 10; i += 1) reportProblem(new Error(`Number ${i}`));
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('are listed for staff until they are solved', async () => {
    localStorage.setItem('mk_logged_in', '1');
    let problems = [{ id: 3, source: 'WEBSITE', summary: 'TypeError: x is undefined', place: '/menu', details: 'at Menu', times: 4, firstSeen: '2027-01-01T06:30:00Z', lastSeen: '2027-01-02T06:30:00Z' }];
    renderApp('/admin/settings/problems', {
      '/api/auth/me': { ...owner, role: 'ADMIN' }, '/api/admin/problems': () => page(...problems),
      'DELETE /api/admin/problems/3': () => { problems = []; return reply(204, null); },
    });
    expect(await screen.findByRole('heading', { level: 1, name: '1 thing went wrong' })).toBeInTheDocument();
    expect(screen.getByText(/^4 times, the last on/)).toHaveTextContent('/menu');
    await click('It is solved');
    expect(await screen.findByRole('heading', { level: 1, name: 'Everything works' })).toBeInTheDocument();
  });
});
