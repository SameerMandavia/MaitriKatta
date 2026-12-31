/**
 * Under which name the scroll position of a page is remembered. The first page of a visit has no key of its own, so
 * without this an address typed into the same tab would open as far down as the page before it.
 */
export const scrollKey = ({ key, pathname }) => (key === 'default' ? pathname : key);
