/* Lets the installed dashboard open without a connection. Orders and other data are never stored. */
const CACHE = 'dashboard-1';
const SHELL = '/admin';
const PLATE = '/images/empty-plate.svg'; // on the page that says there is no connection
const MOST_FILES = 150;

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
