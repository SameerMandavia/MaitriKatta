import { useEffect } from 'react';

/** Colours everything with the `band` class, including the navigation, while the caller is on screen. */
export function useBandColours({ bg, ink }) {
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty('--band', bg);
    style.setProperty('--band-ink', ink);
    return () => {
      style.removeProperty('--band');
      style.removeProperty('--band-ink');
    };
  }, [bg, ink]);
}
