import { useSyncExternalStore } from 'react';

const wide = () => window.matchMedia?.('(min-width: 64rem)');
const watch = (listener) => {
  const query = wide();
  query?.addEventListener('change', listener);
  return () => query?.removeEventListener('change', listener);
};

/** Whether there is room for something next to the page. For what must exist once only; otherwise use CSS. */
export const useWide = () => useSyncExternalStore(watch, () => wide()?.matches ?? false);
