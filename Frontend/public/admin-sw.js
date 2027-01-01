/* Lets the installed dashboard open without a connection, and shows alerts. Orders and other data are never stored. */
const CACHE = 'dashboard-1';
const SHELL = '/admin';
const PLATE = '/images/empty-plate.svg'; // on the page that says there is no connection
const MOST_FILES = 150;
const API = new URL(self.location).searchParams.get('api');
const LIVE = '/admin/orders';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([SHELL, PLATE].map((path) => new Request(path, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)))).then(() => self.clients.claim()),
  );
});

async function keep(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  // Files of old versions are the first ones in the list. The shell is put back whenever a page opens.
  const stored = (await cache.keys()).filter(({ url }) => !url.endsWith(PLATE));
  await Promise.all(stored.slice(0, Math.max(0, stored.length - MOST_FILES)).map((old) => cache.delete(old)));
}

/** The newest page when there is a connection, or else the last one. */
async function openPage(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok && response.headers.get('Content-Type')?.includes('text/html')) event.waitUntil(keep(SHELL, response.clone()));
    return response;
  } catch {
    return (await caches.match(SHELL)) ?? Response.error();
  }
}

/** The names of these files change with their contents, so a stored one is never out of date. */
async function openFile(event) {
  const stored = await caches.match(event.request);
  if (stored) return stored;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(keep(event.request, response.clone()));
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(openPage(event));
  else if (url.pathname.startsWith('/assets/') || url.pathname === PLATE) event.respondWith(openFile(event));
});

const rupees = (paise) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

const show = (title, body, url) => self.registration.showNotification(title, {
  body, tag: url, renotify: true, data: url, icon: '/icons/icon-192.png', vibrate: [300, 150, 300, 150, 300],
});

/** A push is empty, so that the push service learns nothing. What happened comes from our own server. */
async function alertStaff() {
  let title = 'News from the restaurant';
  let body = 'Open the dashboard to see it.'; // also for when this device is logged out or has no connection
  let url = LIVE;
  try {
    const response = await fetch(`${API}/api/admin/push/news`, { credentials: 'include', signal: AbortSignal.timeout(8000) });
    const { latest, waiting, problem } = response.ok ? await response.json() : {};
    if (problem) await show(`Something went wrong ${problem === 'SERVER' ? 'on the server' : 'on the website'}`, 'Open Problems to see it.', '/admin/settings/problems');
    if (problem && !latest) return;
    if (latest) {
      const what = `${latest.dishes} ${latest.dishes === 1 ? 'dish' : 'dishes'}, ${rupees(latest.totalPaise)}`;
      title = latest.kind === 'CANCELLED' ? 'Order cancelled by the customer' : `New order: ${what}`;
      body = latest.kind === 'CANCELLED' ? `${latest.orderNumber}, ${what}` : latest.orderNumber;
      if (waiting > 1) body += `\n${waiting} new orders are waiting`;
      url = `${LIVE}/${latest.orderNumber}`;
    }
  } catch {
    // The general text is shown
  }
  await show(title, body, url);
}

self.addEventListener('push', (event) => event.waitUntil(alertStaff()));

async function openOrder(url) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const dashboard = windows.find((client) => new URL(client.url).pathname.startsWith(SHELL));
  if (!dashboard) return self.clients.openWindow(url);
  await dashboard.focus();
  dashboard.postMessage({ open: url }); // the page goes there itself, and asks first about unsaved changes
  return undefined;
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openOrder(event.notification.data));
});
