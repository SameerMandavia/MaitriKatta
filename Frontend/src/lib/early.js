import { PHOTO_WIDTHS } from './photoSizes.js';

/**
 * How wide the large photo of the homepage is shown. Phones show it at 74vw, but their screens are so fine that a smaller
 * copy looks the same and arrives sooner.
 */
export const HERO_SIZES = '(min-width: 64rem) 39vw, 58vw';

/** What a page asks the API for first, exactly as it asks. */
export const EARLY_REQUESTS = {
  '/': ['/api/settings', '/api/dishes?popular=true&size=8'],
  '/menu': ['/api/settings', '/api/dishes?size=100&page=0'],
};

/**
 * Runs before the scripts have loaded: sends the first requests of the page, and fetches the large photo of the homepage
 * as soon as it is known. The build copies the text of this function into `index.html`, so it can use nothing but its
 * arguments. The answers wait in `window.early` until `api.js` takes them.
 */
function start(apiUrl, requests, widths, sizes) {
  const early = {};
  for (const path of requests[location.pathname] ?? []) {
    early[path] = fetch(apiUrl + path, { credentials: 'include' });
    early[path].catch(() => {}); // whoever takes it sees the error
  }
  window.early = early;
  if (location.pathname !== '/') return;
  early[requests['/'][1]].then((response) => response.clone().json()).then(({ items }) => {
    const name = items.find((dish) => dish.inStock).imageUrl.match(/^(\/images\/.+)\.jpg$/)[1];
    const link = document.createElement('link');
    Object.assign(link, { rel: 'preload', as: 'image', fetchPriority: 'low', imageSizes: sizes, imageSrcset: widths.map((width) => `${name}-${width}.webp ${width}w`).join(', ') });
    document.head.append(link);
  }).catch(() => {}); // the page itself loads the photo then
}

export const earlyScript = (apiUrl) => `(${start})(${[apiUrl, EARLY_REQUESTS, PHOTO_WIDTHS, HERO_SIZES].map((value) => JSON.stringify(value)).join(',')})`;

/** The answer to a request that was sent early. Each can be taken once. */
export function takeEarly(path) {
  const response = window.early?.[path];
  if (response) delete window.early[path];
  return response;
}
