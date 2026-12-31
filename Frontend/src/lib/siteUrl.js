/** The public address of the website, without a slash at the end. Empty while developing. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/+$/, '');
